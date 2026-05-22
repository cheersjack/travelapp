import { SUPABASE_URL, SUPABASE_SERVICE_KEY } from './config.js'

// Placeholder user_id until full auth is set up
const USER_ID = '00000000-0000-0000-0000-000000000001'

function sbHeaders() {
  return {
    'apikey': SUPABASE_SERVICE_KEY,
    'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates,return=representation',
  }
}

async function upsertList(googleListId, name) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/lists?on_conflict=user_id,google_list_id`, {
    method: 'POST',
    headers: sbHeaders(),
    body: JSON.stringify({ user_id: USER_ID, google_list_id: googleListId, name }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`List upsert failed: ${JSON.stringify(data)}`)
  return data[0]?.id
}

async function upsertPlaces(listDbId, places) {
  if (!places.length) return
  const rows = places
    .filter(p => p.googlePlaceId)
    .map(p => ({
      user_id: USER_ID,
      list_id: listDbId,
      name: p.name,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      google_place_id: p.googlePlaceId,
    }))
  const res = await fetch(`${SUPABASE_URL}/rest/v1/places?on_conflict=list_id,google_place_id`, {
    method: 'POST',
    headers: { ...sbHeaders(), 'Prefer': 'resolution=ignore-duplicates' },
    body: JSON.stringify(rows),
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(`Places upsert failed: ${JSON.stringify(data)}`)
  }
}

function buildListUrl(listId) {
  return `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=en&pb=!1m4!1s${listId}!2e1!3m1!1e1!2e2!3e3!4i500!6m3!1sZpwPasWwNo2w4-EPhP_A8AQ!7e81!28e2!8i3!16b1`
}

function parseListResponse(raw) {
  try {
    const json = raw.replace(/^\s*\)\]\}'\s*/, '')
    const data = JSON.parse(json)
    const listData = data[0]
    const listId   = listData[0][0]
    const listName = listData[4]
    const entries  = listData[8] || []

    const places = []
    for (const entry of entries) {
      if (!entry || !entry[1]) continue
      const pd   = entry[1]
      const name = entry[2]
      if (!name) continue

      const address       = pd[2] || pd[4] || ''
      const coords        = pd[5]
      const lat           = coords ? coords[2] : null
      const lng           = coords ? coords[3] : null
      const googlePlaceId = pd[6]?.[0] ?? null

      places.push({ name, address, lat, lng, googlePlaceId })
    }

    return { listId, listName, places }
  } catch (e) {
    console.error('[TravelApp] Parse error:', e)
    return null
  }
}

async function fetchList(listId) {
  const url = buildListUrl(listId)
  console.log('[TravelApp] Fetching list:', url)

  const response = await fetch(url, {
    credentials: 'include',
    headers: { 'Accept': '*/*' },
  })

  if (!response.ok) {
    console.error('[TravelApp] Fetch failed:', response.status)
    return null
  }

  const text = await response.text()
  return parseListResponse(text)
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'FETCH_LIST') {
    ;(async () => {
      try {
        const parsed = await fetchList(message.listId)
        if (!parsed) { sendResponse({ ok: false, error: 'Parse failed' }); return }

        console.log('[TravelApp] Syncing:', parsed.listName, `(${parsed.places.length} places)`)

        const listDbId = await upsertList(parsed.listId, parsed.listName)
        await upsertPlaces(listDbId, parsed.places)

        console.log('[TravelApp] ✓ Synced to Supabase:', parsed.listName)
        sendResponse({ ok: true, listName: parsed.listName, count: parsed.places.length })
      } catch (e) {
        console.error('[TravelApp] Sync error:', e)
        sendResponse({ ok: false, error: e.message })
      }
    })()
    return true
  }
})
