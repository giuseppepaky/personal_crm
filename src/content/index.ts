import { startObserver } from './observer'
import { injectThreadButtons } from './injector'

// Only run on Gmail
if (window.location.hostname === 'mail.google.com') {
  startObserver()

  // Re-inject buttons on DOM changes (Gmail is a SPA)
  const injectorObserver = new MutationObserver(() => injectThreadButtons())
  injectorObserver.observe(document.body, { childList: true, subtree: true })
  injectThreadButtons()
}
