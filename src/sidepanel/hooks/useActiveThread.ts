import { useEffect, useState } from 'react'
import { MSG } from '../../shared/messages'
import type { ThreadActivatedPayload } from '../../shared/messages'

export function useActiveThread() {
  const [activeThread, setActiveThread] = useState<ThreadActivatedPayload | null>(null)

  useEffect(() => {
    const listener = (message: { type: string; payload: ThreadActivatedPayload }) => {
      if (message.type === MSG.THREAD_ACTIVATED) {
        setActiveThread(message.payload)
      }
    }
    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [])

  return { activeThread }
}
