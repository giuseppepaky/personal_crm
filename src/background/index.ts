import { bootstrapSupabaseSession, getFreshGoogleToken, getSupabaseClient } from './auth'
import { getUserPipeline, moveCard, createCard, markCardOrphaned, batchUpsertCardPositions } from './supabase'
import { fetchRecentThreads, checkThreadExists } from './gmail'
import { runOutboxWorker } from './outbox'
import { evaluateNewThread, writeStageChangeOutbox } from './automations'
import { MSG } from '../shared/messages'
import { initial } from '../shared/lexorank'
import type { CardMovePayload } from '../shared/messages'
import type { Stage } from '../shared/types'

const POLL_ALARM = 'POLL_THREADS'
const ORPHAN_ALARM = 'CHECK_ORPHANS'

// Setup alarms on install/startup
chrome.runtime.onInstalled.addListener(async () => {
  await bootstrapSupabaseSession()
  chrome.alarms.create(POLL_ALARM, { periodInMinutes: 2 })
  chrome.alarms.create(ORPHAN_ALARM, { periodInMinutes: 60 * 24 })
  await initPipelineIfNeeded()
})

chrome.runtime.onStartup.addListener(async () => {
  await bootstrapSupabaseSession()
})

// Alarm handler
chrome.alarms.onAlarm.addListener(async (alarm) => {
  const token = await getFreshGoogleToken().catch(() => null)
  if (!token) return

  if (alarm.name === POLL_ALARM) {
    await handlePollThreads(token)
    await runOutboxWorker(token)
  }
  if (alarm.name === ORPHAN_ALARM) {
    await handleCheckOrphans(token)
  }
})

// Message router
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message).then(sendResponse).catch(console.error)
  return true // keep channel open for async response
})

async function handleMessage(message: { type: string; payload: unknown }): Promise<unknown> {
  switch (message.type) {
    case MSG.CARD_MOVE: {
      const payload = message.payload as CardMovePayload
      return handleCardMove(payload)
    }
    case 'GET_PIPELINE_DATA': {
      const data = await getUserPipeline()
      if (data) broadcast({ type: MSG.PIPELINE_DATA, payload: data })
      return null
    }
    case 'REBALANCE_CARDS': {
      const cards = message.payload as { id: string; position: string; stage_id: string }[]
      await batchUpsertCardPositions(cards)
      return null
    }
    case 'ADD_THREAD_TO_CRM': {
      // Manual "add to CRM" button from content script — unconditionally adds thread to first stage
      const { threadId } = message.payload as { threadId: string }
      const pipelineData = await getUserPipeline()
      if (!pipelineData || !pipelineData.stages.length) return null
      const token = await getFreshGoogleToken()
      const { fetchThread } = await import('./gmail')
      const thread = await fetchThread(token, threadId)
      if (!thread) return null
      const { data: { user } } = await getSupabaseClient().auth.getUser()
      if (!user) return null
      const firstStage = [...pipelineData.stages].sort((a, b) => a.position.localeCompare(b.position))[0]
      // Direct insert — does NOT go through automation filters
      await createCard({
        pipeline_id: pipelineData.pipeline.id,
        stage_id: firstStage.id,
        user_id: user.id,
        gmail_thread_id: thread.id,
        gmail_thread_missing: false,
        subject: thread.subject,
        snippet: thread.snippet,
        contact_email: thread.from,
        position: initial(),
      })
      broadcast({ type: MSG.PIPELINE_DATA, payload: await getUserPipeline() })
      return null
    }
    default:
      return null
  }
}

async function handleCardMove(payload: CardMovePayload) {
  const { cardId, fromStageId, toStageId, newPosition } = payload

  // Fetch current server state before attempting move — needed for NACK rollback
  const pipelineDataBefore = await getUserPipeline()
  const serverCardState = pipelineDataBefore?.cards.find(c => c.id === cardId) ?? null

  try {
    if (!pipelineDataBefore) throw new Error('No pipeline')

    const card = await moveCard(cardId, toStageId, newPosition)

    const stageMap = new Map<string, Stage>(pipelineDataBefore.stages.map(s => [s.id, s]))
    const oldLabel = stageMap.get(fromStageId)?.gmail_label_id ?? null
    const newLabel = stageMap.get(toStageId)?.gmail_label_id ?? null
    const { data: { user } } = await getSupabaseClient().auth.getUser()

    if (user && card.gmail_thread_id) {
      await writeStageChangeOutbox(user.id, card.gmail_thread_id, oldLabel, newLabel)
    }

    broadcast({ type: MSG.CARD_MOVE_ACK, payload: { cardId } })
    broadcast({ type: MSG.PIPELINE_DATA, payload: await getUserPipeline() })
  } catch (e) {
    // Return actual server state so Side Panel can snap card back correctly
    broadcast({ type: MSG.CARD_MOVE_NACK, payload: { cardId, serverState: serverCardState } })
    broadcast({ type: MSG.SYNC_ERROR, payload: { message: String(e) } })
  }
}

async function handlePollThreads(token: string) {
  const stored = await chrome.storage.local.get('last_polled_at')
  const since = stored.last_polled_at ? new Date(stored.last_polled_at) : new Date(Date.now() - 60 * 60 * 1000)

  const threads = await fetchRecentThreads(token, since)
  const pipelineData = await getUserPipeline()
  if (!pipelineData) return

  const { data: { user } } = await getSupabaseClient().auth.getUser()
  if (!user) return

  for (const thread of threads) {
    await evaluateNewThread(pipelineData.pipeline.id, user.id, thread)
  }

  await chrome.storage.local.set({ last_polled_at: new Date().toISOString() })
  broadcast({ type: MSG.PIPELINE_DATA, payload: await getUserPipeline() })
}

async function handleCheckOrphans(token: string) {
  const pipelineData = await getUserPipeline()
  if (!pipelineData) return

  const candidates = pipelineData.cards.filter(c => c.gmail_thread_id && !c.gmail_thread_missing)
  for (let i = 0; i < candidates.length; i += 10) {
    const batch = candidates.slice(i, i + 10)
    await Promise.all(batch.map(async card => {
      const exists = await checkThreadExists(token, card.gmail_thread_id!)
      if (!exists) await markCardOrphaned(card.id)
    }))
  }
}

async function initPipelineIfNeeded() {
  const pipelineData = await getUserPipeline()
  if (!pipelineData) {
    const { createPipelineForUser, createDefaultStages } = await import('./supabase')
    const { data: { user } } = await getSupabaseClient().auth.getUser()
    if (!user) return
    const pipeline = await createPipelineForUser(user.id)
    await createDefaultStages(pipeline.id)
  }
}

function broadcast(message: unknown) {
  chrome.runtime.sendMessage(message).catch(() => {/* side panel may not be open */})
}
