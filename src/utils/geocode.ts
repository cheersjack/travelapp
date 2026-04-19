export interface GeoResult {
  lat: number
  lng: number
}

export interface PlaceSuggestion {
  name: string
  shortAddress: string
  fullAddress: string
  lat: number
  lng: number
}

export async function geocodeAddress(address: string): Promise<GeoResult | null> {
  if (!address.trim()) return null
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'en', 'User-Agent': 'TravelPlannerApp/1.0' },
    })
    const data = await res.json()
    if (data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) }
    }
    return null
  } catch {
    return null
  }
}

export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  if (query.trim().length < 2) return []
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=6&addressdetails=1`
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'en', 'User-Agent': 'TravelPlannerApp/1.0' },
    })
    const data = await res.json()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return data.map((r: any) => {
      const parts = (r.display_name as string).split(',').map((p: string) => p.trim())
      const name = r.name || parts[0]
      // Build a short context: meaningful non-numeric tail parts
      const tail = parts.slice(1).filter((p: string) => !/^\d+$/.test(p) && p !== name)
      const city = tail.find((p: string) => r.address?.city === p || r.address?.town === p || r.address?.village === p)
      const country = r.address?.country
      const context = [city, country].filter(Boolean).join(', ')
      return {
        name,
        shortAddress: context || parts.slice(-2).join(', '),
        fullAddress: r.display_name,
        lat: parseFloat(r.lat),
        lng: parseFloat(r.lon),
      }
    })
  } catch {
    return []
  }
}
