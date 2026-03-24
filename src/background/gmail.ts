import type { GmailThread } from '../shared/types'

const GMAIL_BASE = 'https://www.googleapis.com/gmail/v1/users/me'
const MAX_LABEL_OPS_PER_TICK = 10

async function gmailFetch(token: string, path: string, options: RequestInit = {}): Promise<unknown> {
  const url = `${GMAIL_BASE}${path}`
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  })

  if (res.status === 429) throw new RateLimitError('Gmail API rate limit exceeded')
  if (!res.ok) {
    if (res.status === 404) throw new NotFoundError(`Gmail resource not found: ${path}`)
    throw new Error(`Gmail API error ${res.status} for ${path}`)
  }
  return res.json()
}

export class RateLimitError extends Error { name = 'RateLimitError' }
export class NotFoundError extends Error { name = 'NotFoundError' }

/** Fetch threads created after `since` */
export async function fetchRecentThreads(token: string, since: Date): Promise<GmailThread[]> {
  const afterEpoch = Math.floor(since.getTime() / 1000)
  const list = await gmailFetch(token, `/threads?q=after:${afterEpoch}&maxResults=50`) as {
    threads?: { id: string }[]
  }
  if (!list.threads?.length) return []

  const threads = await Promise.all(
    list.threads.map(t => fetchThread(token, t.id))
  )
  return threads.filter(Boolean) as GmailThread[]
}

export async function fetchThread(token: string, threadId: string): Promise<GmailThread | null> {
  try {
    const data = await gmailFetch(token, `/threads/${threadId}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`) as {
      id: string
      snippet: string
      payload: { headers: { name: string; value: string }[] }
    }
    const headers = data.payload?.headers ?? []
    const subject = headers.find(h => h.name === 'Subject')?.value ?? '(no subject)'
    const from = headers.find(h => h.name === 'From')?.value ?? ''
    return { id: data.id, subject, snippet: data.snippet, from }
  } catch (e) {
    if (e instanceof NotFoundError) return null
    throw e
  }
}

export async function checkThreadExists(token: string, threadId: string): Promise<boolean> {
  try {
    await gmailFetch(token, `/threads/${threadId}?format=minimal`)
    return true
  } catch (e) {
    if (e instanceof NotFoundError) return false
    throw e
  }
}

export async function applyLabel(token: string, threadId: string, labelId: string): Promise<void> {
  await gmailFetch(token, `/threads/${threadId}/modify`, {
    method: 'POST',
    body: JSON.stringify({ addLabelIds: [labelId] }),
  })
}

export async function removeLabel(token: string, threadId: string, labelId: string): Promise<void> {
  await gmailFetch(token, `/threads/${threadId}/modify`, {
    method: 'POST',
    body: JSON.stringify({ removeLabelIds: [labelId] }),
  })
}

export async function createGmailLabel(token: string, name: string): Promise<string> {
  const data = await gmailFetch(token, '/labels', {
    method: 'POST',
    body: JSON.stringify({ name, labelListVisibility: 'labelShow', messageListVisibility: 'show' }),
  }) as { id: string }
  return data.id
}

/** Process up to MAX_LABEL_OPS_PER_TICK label operations */
export async function batchLabelOps(
  token: string,
  ops: Array<{ threadId: string; action: 'add_label' | 'remove_label'; labelId: string }>
): Promise<{ success: string[]; failed: string[] }> {
  const limited = ops.slice(0, MAX_LABEL_OPS_PER_TICK)
  const success: string[] = []
  const failed: string[] = []

  for (const op of limited) {
    try {
      if (op.action === 'add_label') await applyLabel(token, op.threadId, op.labelId)
      else await removeLabel(token, op.threadId, op.labelId)
      success.push(op.threadId)
    } catch {
      failed.push(op.threadId)
    }
  }
  return { success, failed }
}
