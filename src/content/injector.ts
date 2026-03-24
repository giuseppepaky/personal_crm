// Injects a small "Add to CRM" button on thread rows in Gmail inbox
// Kept minimal to reduce breakage risk on Gmail DOM changes

const INJECTED_ATTR = 'data-crm-injected'

export function injectThreadButtons() {
  const rows = document.querySelectorAll(`tr.zA:not([${INJECTED_ATTR}])`)
  rows.forEach(row => {
    const threadId = row.getAttribute('data-legacy-thread-id')
    if (!threadId) return

    const btn = document.createElement('button')
    btn.textContent = '+'
    btn.title = 'Add to CRM pipeline'
    btn.className = 'crm-add-btn'
    btn.style.cssText = 'font-size:12px;padding:2px 6px;margin-left:4px;cursor:pointer;border:1px solid #ccc;border-radius:4px;background:#fff'
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      chrome.runtime.sendMessage({
        type: 'ADD_THREAD_TO_CRM',
        payload: { threadId },
      }).catch(() => {})
    })

    // Append to last cell of row to avoid Gmail's click handlers
    const lastCell = row.querySelector('td:last-child')
    if (lastCell) {
      lastCell.appendChild(btn)
      row.setAttribute(INJECTED_ATTR, '1')
    }
  })
}
