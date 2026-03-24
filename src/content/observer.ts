import { MSG } from '../shared/messages'

// All Gmail DOM selectors in one place — update here when Gmail changes
const SELECTORS = {
  // Thread rows in the inbox list
  threadRow: 'tr.zA',
  threadIdAttr: 'data-legacy-thread-id',
  // Active thread view
  threadView: '.AO .nH .if',
  threadViewIdAttr: 'data-thread-id',
}

void SELECTORS // used by injector.ts and future consumers

let lastThreadId: string | null = null

function getThreadIdFromUrl(): string | null {
  const match = window.location.hash.match(/#(?:inbox|all|sent|drafts)\/([a-f0-9]+)/i)
  return match?.[1] ?? null
}

async function notifyThreadActivated(threadId: string) {
  if (threadId === lastThreadId) return
  lastThreadId = threadId

  // Send minimal info — Background will fetch full thread data
  chrome.runtime.sendMessage({
    type: MSG.THREAD_ACTIVATED,
    payload: { threadId, subject: '', snippet: '', from: '' },
  }).catch(() => {/* background may not be ready */})
}

export function startObserver() {
  // Watch for Gmail URL hash changes (SPA navigation)
  window.addEventListener('hashchange', () => {
    const threadId = getThreadIdFromUrl()
    if (threadId) notifyThreadActivated(threadId)
  })

  // Also observe DOM mutations for cases where hash doesn't change
  const observer = new MutationObserver(() => {
    const threadId = getThreadIdFromUrl()
    if (threadId) notifyThreadActivated(threadId)
  })

  observer.observe(document.body, { childList: true, subtree: true })

  // Check immediately on load
  const threadId = getThreadIdFromUrl()
  if (threadId) notifyThreadActivated(threadId)

  return observer
}
