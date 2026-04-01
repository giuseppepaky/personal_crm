import { supabase } from './supabase'

/**
 * Gmail API client wrapper
 * Uses Google access token from Supabase session (provider_token)
 */

export interface GmailLabel {
  id: string
  name: string
  type: string
  messagesList?: { messages: string[] }
}

export interface GmailThread {
  id: string
  historyId: string
  messages: GmailMessage[]
  snippet: string
}

export interface GmailMessage {
  id: string
  threadId: string
  snippet: string
  payload: {
    headers: { name: string; value: string }[]
    mimeType: string
    body?: { data: string }
  }
}

/**
 * Get Google access token from Supabase session
 * Must be called in a client component or server action with session
 */
export async function getAccessToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.provider_token ?? null
}

/**
 * Fetch thread details by ID
 */
export async function getThread(threadId: string): Promise<GmailThread | null> {
  const token = await getAccessToken()
  if (!token) throw new Error('No access token')

  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${threadId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!res.ok) {
    if (res.status === 404) return null
    throw new Error(`Gmail API error: ${res.status}`)
  }

  return res.json()
}

/**
 * List all Gmail labels
 */
export async function listLabels(): Promise<GmailLabel[]> {
  const token = await getAccessToken()
  if (!token) throw new Error('No access token')

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!res.ok) {
    throw new Error(`Gmail API error: ${res.status}`)
  }

  const data = await res.json()
  return data.labels ?? []
}

/**
 * Create a new Gmail label
 */
export async function createLabel(name: string, labelListVisibility?: 'labelShow' | 'labelHide'): Promise<GmailLabel> {
  const token = await getAccessToken()
  if (!token) throw new Error('No access token')

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      labelListVisibility: labelListVisibility ?? 'labelShow',
    }),
  })

  if (!res.ok) {
    throw new Error(`Gmail API error: ${res.status}`)
  }

  return res.json()
}

/**
 * Modify labels on a thread (add/remove)
 */
export async function modifyThreadLabels(
  threadId: string,
  {
    addLabelIds = [] as string[],
    removeLabelIds = [] as string[],
  }: {
    addLabelIds?: string[]
    removeLabelIds?: string[]
  }
): Promise<void> {
  const token = await getAccessToken()
  if (!token) throw new Error('No access token')

  if (addLabelIds.length === 0 && removeLabelIds.length === 0) return

  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${threadId}/modify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      addLabelIds,
      removeLabelIds,
    }),
  })

  if (!res.ok) {
    throw new Error(`Gmail API error: ${res.status}`)
  }
}

/**
 * Subscribe to Gmail push notifications (watch)
 * Returns watch expiration (millis since epoch) and the Google Pub/Sub topic
 */
export async function watchInbox(): Promise<{ expiration: number; topicName: string }> {
  const token = await getAccessToken()
  if (!token) throw new Error('No access token')

  // TODO: configure your Pub/Sub topic in Google Cloud and set via env var
  const topicName = process.env.NEXT_PUBLIC_GMAIL_WATCH_TOPIC!

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/watch', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      topicName,
      labelIds: ['INBOX'],
    }),
  })

  if (!res.ok) {
    throw new Error(`Gmail API error: ${res.status}`)
  }

  const data = await res.json()
  return {
    expiration: data.expiration,
    topicName: data.topicName,
  }
}

/**
 * Stop a watch
 */
export async function stopWatch(): Promise<void> {
  const token = await getAccessToken()
  if (!token) throw new Error('No access token')

  await fetch('https://gmail.googleapis.com/gmail/v1/users/me/stop', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}
