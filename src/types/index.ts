export interface CityInput {
  name: string
  lat?: number
  lng?: number
}

export interface Trip {
  id: string
  name: string
  emoji: string
  cities: string[]
  cityColors: Record<string, string>
  cityLocations: Record<string, { lat: number, lng: number }>
  startDate?: string // YYYY-MM-DD
  endDate?: string   // YYYY-MM-DD
  cityDateRanges?: Record<string, { start: string, end: string }>
}

export interface TripDay {
  id: string
  tripId: string
  date: string // YYYY-MM-DD
  city: string | null
  activities: PlaceEntry[]
  travel: TravelSegment[]
  notes?: string
}

export interface PlaceEntry {
  id: string
  name: string
  address: string
  notes: string
  icon?: string
  lat?: number
  lng?: number
}

export interface TravelSegment {
  id: string
  type: 'flight' | 'train' | 'car' | 'ferry' | 'other'
  from: string
  to: string
  departureTime: string
  arrivalTime: string
  details: string
  booked: boolean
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

export interface Accommodation {
  id: string
  city: string
  description: string
  link: string
  nightlyRate: string
  locationName?: string
  lat?: number
  lng?: number
}

export interface PlanningLink {
  id: string
  category: 'accommodation' | 'other'
  url: string
  title?: string
  price?: string
}

export type AppView = 'dashboard' | 'trip'
