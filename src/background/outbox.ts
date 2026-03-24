import { getPendingOutbox, updateOutboxRecord } from './supabase'
import { applyLabel, removeLabel, RateLimitError } from './gmail'

const MAX_ATTEMPTS = 3
const BACKOFF_MS = [1000, 2000, 4000]

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)) }

export async function runOutboxWorker(googleToken: string): Promise<{ processed: number; failed: number }> {
  const records = await getPendingOutbox()
  let processed = 0
  let failed = 0

  for (const record of records) {
    const backoff = BACKOFF_MS[record.attempts] ?? 4000
    const now = new Date().toISOString()

    try {
      if (record.action === 'add_label') {
        await applyLabel(googleToken, record.thread_id, record.label_id)
      } else {
        await removeLabel(googleToken, record.thread_id, record.label_id)
      }
      await updateOutboxRecord(record.id, { status: 'done', attempts: record.attempts + 1, last_attempt: now })
      processed++
    } catch (e) {
      if (e instanceof RateLimitError) await sleep(backoff)

      const nextAttempts = record.attempts + 1
      const nextStatus = nextAttempts >= MAX_ATTEMPTS ? 'failed' : 'pending'
      await updateOutboxRecord(record.id, { status: nextStatus, attempts: nextAttempts, last_attempt: now })

      if (nextStatus === 'failed') failed++
    }
  }

  return { processed, failed }
}
