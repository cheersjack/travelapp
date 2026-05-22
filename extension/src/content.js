// Content script — detects Google Maps list pages and triggers a sync

function getListIdFromUrl(url) {
  // Format 1: /maps/placelists/list/{ID}
  const m1 = url.match(/\/maps\/placelists\/list\/([^?#/]+)/)
  if (m1) return m1[1]

  // Format 2: data=...!2s{ID}!... (embedded in Maps URL)
  const m2 = url.match(/[!&]2s([A-Za-z0-9_-]{15,})/)
  if (m2) return m2[1]

  return null
}

function checkAndSync() {
  const listId = getListIdFromUrl(window.location.href)
  if (!listId) return

  console.log('[TravelApp] Detected list page, list ID:', listId)
  chrome.runtime.sendMessage({ type: 'FETCH_LIST', listId })
}

// Check on load
checkAndSync()

// Watch for navigation within the Maps SPA
let lastUrl = window.location.href
const observer = new MutationObserver(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href
    checkAndSync()
  }
})
observer.observe(document.body, { childList: true, subtree: true })

console.log('[TravelApp] Maps sync content script loaded')
