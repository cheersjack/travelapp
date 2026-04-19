export interface Trip {
  id: string
  name: string
  emoji: string
  cities: string[]
  cityColors: Record<string, string>
}

export interface TripDay {
  id: string
  tripId: string
  date: string // YYYY-MM-DD
  city: string | null
  activities: PlaceEntry[]
  travel: TravelSegment | null
  notes?: string
}

export interface PlaceEntry {
  id: string
  name: string
  address: string
  notes: string
  lat?: number
  lng?: number
}

export interface TravelSegment {
  type: 'flight' | 'train' | 'car' | 'ferry' | 'other'
  from: string
  to: string
  details: string
}

export interface TripLink {
  id: string
  label: string
  url: string
}

export type BudgetCategory = 'flight' | 'accommodation' | 'food' | 'activities' | 'transport' | 'other'

export interface BudgetItem {
  id: string
  description: string
  category: BudgetCategory
  amount: number
}

export interface TripBudget {
  currency: string
  items: BudgetItem[]
}

export type AppView = 'dashboard' | 'trip'
