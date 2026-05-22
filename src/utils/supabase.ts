import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://pavtsebqiunigzrwxncr.supabase.co',
  'sb_publishable_GnmUXyLAgj_HnqPAxbMDcA_tB6yrK5Q'
)

export interface ImportedList {
  id: string
  name: string
  google_list_id: string
}

export interface ImportedPlace {
  id: string
  name: string
  address: string | null
  lat: number | null
  lng: number | null
  google_place_id: string | null
}

export async function fetchLists(): Promise<ImportedList[]> {
  const { data, error } = await supabase.from('lists').select('id, name, google_list_id').order('created_at', { ascending: false })
  if (error) { console.error('fetchLists error:', error); return [] }
  return data ?? []
}

export async function fetchPlacesForList(listId: string): Promise<ImportedPlace[]> {
  const { data, error } = await supabase.from('places').select('id, name, address, lat, lng, google_place_id').eq('list_id', listId)
  if (error) { console.error('fetchPlaces error:', error); return [] }
  return data ?? []
}
