import type { Pipeline, Stage, Card, Automation, OutboxRecord, PipelineData } from '../shared/types'
import { getSupabaseClient } from './auth'

let _seq = 0
function nextSeq() { return ++_seq }

export async function getUserPipeline(): Promise<PipelineData | null> {
  const sb = getSupabaseClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return null

  const { data: pipeline } = await sb
    .from('pipelines')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (!pipeline) return null

  const { data: stages } = await sb
    .from('stages')
    .select('*')
    .eq('pipeline_id', pipeline.id)
    .order('position')

  const { data: cards } = await sb
    .from('cards')
    .select('*')
    .eq('pipeline_id', pipeline.id)
    .order('position')

  return { pipeline, stages: stages ?? [], cards: cards ?? [], seq: nextSeq() }
}

export async function createPipelineForUser(userId: string): Promise<Pipeline> {
  const sb = getSupabaseClient()
  const { data, error } = await sb
    .from('pipelines')
    .insert({ user_id: userId, name: 'My Pipeline' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function createDefaultStages(pipelineId: string): Promise<Stage[]> {
  const sb = getSupabaseClient()
  const defaults = [
    { pipeline_id: pipelineId, name: 'Leads', position: 'f', color: '#6366f1', gmail_label_id: null },
    { pipeline_id: pipelineId, name: 'Contacted', position: 'n', color: '#f59e0b', gmail_label_id: null },
    { pipeline_id: pipelineId, name: 'Closed', position: 'v', color: '#10b981', gmail_label_id: null },
  ]
  const { data, error } = await sb.from('stages').insert(defaults).select()
  if (error) throw error
  return data
}

export async function createCard(card: Omit<Card, 'id' | 'created_at' | 'updated_at'>): Promise<Card> {
  const sb = getSupabaseClient()
  const { data, error } = await sb.from('cards').insert(card).select().single()
  if (error) throw error
  return data
}

export async function moveCard(cardId: string, stageId: string, position: string): Promise<Card> {
  const sb = getSupabaseClient()
  const { data, error } = await sb
    .from('cards')
    .update({ stage_id: stageId, position, updated_at: new Date().toISOString() })
    .eq('id', cardId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteCard(cardId: string): Promise<void> {
  const sb = getSupabaseClient()
  const { error } = await sb.from('cards').delete().eq('id', cardId)
  if (error) throw error
}

export async function getActiveAutomations(pipelineId: string): Promise<Automation[]> {
  const sb = getSupabaseClient()
  const { data } = await sb
    .from('automations')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .eq('enabled', true)
  return data ?? []
}

export async function getPendingOutbox(): Promise<OutboxRecord[]> {
  const sb = getSupabaseClient()
  const { data } = await sb
    .from('gmail_sync_outbox')
    .select('*')
    .eq('status', 'pending')
    .order('created_at')
    .limit(10)
  return data ?? []
}

export async function updateOutboxRecord(
  id: string,
  update: { status: 'done' | 'failed' | 'pending'; attempts: number; last_attempt: string }
): Promise<void> {
  const sb = getSupabaseClient()
  await sb.from('gmail_sync_outbox').update(update).eq('id', id)
}

export async function writeOutbox(records: Omit<OutboxRecord, 'id' | 'created_at' | 'attempts' | 'last_attempt' | 'status'>[]): Promise<void> {
  const sb = getSupabaseClient()
  const { error } = await sb.from('gmail_sync_outbox').insert(records)
  if (error) throw error
}

export async function markCardOrphaned(cardId: string): Promise<void> {
  const sb = getSupabaseClient()
  await sb.from('cards').update({ gmail_thread_missing: true }).eq('id', cardId)
}

export async function batchUpsertCardPositions(cards: { id: string; position: string; stage_id: string }[]): Promise<void> {
  const sb = getSupabaseClient()
  await sb.from('cards').upsert(cards, { onConflict: 'id' })
}
