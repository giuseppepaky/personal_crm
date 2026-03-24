import type { AutomationConfig, GmailThread } from '../shared/types'
import { getActiveAutomations, createCard, writeOutbox } from './supabase'
import { initial } from '../shared/lexorank'

function matchesThread(config: AutomationConfig, thread: GmailThread): boolean {
  if (config.filter_from_domain) {
    const domain = thread.from.split('@')[1]?.toLowerCase() ?? ''
    if (!domain.includes(config.filter_from_domain.toLowerCase())) return false
  }
  if (config.filter_subject_contains) {
    if (!thread.subject.toLowerCase().includes(config.filter_subject_contains.toLowerCase())) return false
  }
  return true
}

/** Evaluate new_thread automations for a given thread */
export async function evaluateNewThread(
  pipelineId: string,
  userId: string,
  thread: GmailThread
): Promise<void> {
  const automations = await getActiveAutomations(pipelineId)
  const newThreadAutomations = automations.filter(a => a.trigger_type === 'new_thread')

  for (const automation of newThreadAutomations) {
    if (!matchesThread(automation.config, thread)) continue

    const stageId = automation.config.target_stage_id
    if (!stageId) continue

    const card = await createCard({
      pipeline_id: pipelineId,
      stage_id: stageId,
      user_id: userId,
      gmail_thread_id: thread.id,
      gmail_thread_missing: false,
      subject: thread.subject,
      snippet: thread.snippet,
      contact_email: thread.from,
      position: initial(),
    })

    void card
  }
}

/** Write outbox records for a stage_change event */
export async function writeStageChangeOutbox(
  userId: string,
  threadId: string,
  oldLabelId: string | null,
  newLabelId: string | null
): Promise<void> {
  const records = []
  if (oldLabelId) {
    records.push({ user_id: userId, thread_id: threadId, action: 'remove_label' as const, label_id: oldLabelId })
  }
  if (newLabelId) {
    records.push({ user_id: userId, thread_id: threadId, action: 'add_label' as const, label_id: newLabelId })
  }
  if (records.length) await writeOutbox(records)
}
