import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { useStorage } from './hooks/useStorage'
import type { Trip, TripDay, PlaceEntry, TravelSegment, TripLink, BudgetItem, TripBudget } from './types'
import { assignCityColors } from './utils/colors'
import { TripView } from './components/TripView'

export default function App() {
  const [trips, setTrips] = useStorage<Trip[]>('travel_trips', [])
  const [days, setDays] = useStorage<TripDay[]>('travel_days', [])
  const [ideas, setIdeas] = useStorage<Record<string, PlaceEntry[]>>('travel_ideas', {})
  const [links, setLinks] = useStorage<Record<string, TripLink[]>>('travel_links', {})
  const [budgets, setBudgets] = useStorage<Record<string, TripBudget>>('travel_budget', {})

  const [currentTripId, setCurrentTripId] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem('travel_trips')
      const t = stored ? (JSON.parse(stored) as { id: string }[]) : []
      return t[0]?.id ?? null
    } catch { return null }
  })

  const currentTrip = trips.find(t => t.id === currentTripId) ?? null
  const currentDays = days.filter(d => d.tripId === currentTripId)
  const currentIdeas = currentTripId ? (ideas[currentTripId] ?? []) : []
  const currentLinks = currentTripId ? (links[currentTripId] ?? []) : []
  const currentBudget = currentTripId ? (budgets[currentTripId] ?? { currency: '£', items: [] }) : { currency: '£', items: [] }

  function createTrip(name: string, cities: string[], emoji: string) {
    const id = uuid()
    const cityColors = assignCityColors(cities)
    const trip: Trip = { id, name, emoji, cities, cityColors }
    setTrips(prev => [...prev, trip])
    setIdeas(prev => ({ ...prev, [id]: [] }))
    setLinks(prev => ({ ...prev, [id]: [] }))
    setBudgets(prev => ({ ...prev, [id]: { currency: '£', items: [] } }))
    setCurrentTripId(id)
  }

  function deleteTrip(tripId: string) {
    setTrips(prev => {
      const next = prev.filter(t => t.id !== tripId)
      if (currentTripId === tripId) {
        setCurrentTripId(next[0]?.id ?? null)
      }
      return next
    })
    setDays(prev => prev.filter(d => d.tripId !== tripId))
    const cleanup = <T extends object>(prev: Record<string, T>) => {
      const next = { ...prev }; delete next[tripId]; return next
    }
    setIdeas(cleanup)
    setLinks(cleanup)
    setBudgets(cleanup)
  }

  function setTripEmoji(tripId: string, emoji: string) {
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, emoji } : t))
  }

  function addDay(tripId: string, date: string) {
    setDays(prev => {
      if (prev.some(d => d.tripId === tripId && d.date === date)) return prev
      return [...prev, { id: uuid(), tripId, date, city: null, activities: [], travel: null }]
    })
  }

  function removeDay(tripId: string, dayId: string) {
    setDays(prev => prev.filter(d => !(d.tripId === tripId && d.id === dayId)))
  }

  function renameCity(tripId: string, oldName: string, newName: string) {
    setTrips(prev => prev.map(t => {
      if (t.id !== tripId) return t
      const cities = t.cities.map(c => c === oldName ? newName : c)
      const cityColors: Record<string, string> = {}
      for (const city of cities) {
        cityColors[city] = city === newName ? (t.cityColors[oldName] ?? '#ccc') : (t.cityColors[city] ?? '#ccc')
      }
      return { ...t, cities, cityColors }
    }))
    setDays(prev => prev.map(d =>
      d.tripId === tripId && d.city === oldName ? { ...d, city: newName } : d
    ))
  }

  function updateDay(dayId: string, updates: Partial<TripDay>) {
    setDays(prev => prev.map(d => d.id === dayId ? { ...d, ...updates } : d))
  }

  function addActivityToDay(dayId: string, place: PlaceEntry) {
    setDays(prev => prev.map(d =>
      d.id === dayId ? { ...d, activities: [...d.activities, place] } : d
    ))
  }

  function updateActivityInDay(dayId: string, placeId: string, updates: Partial<PlaceEntry>) {
    setDays(prev => prev.map(d =>
      d.id === dayId
        ? { ...d, activities: d.activities.map(a => a.id === placeId ? { ...a, ...updates } : a) }
        : d
    ))
  }

  function removeActivityFromDay(dayId: string, placeId: string) {
    setDays(prev => prev.map(d =>
      d.id === dayId ? { ...d, activities: d.activities.filter(a => a.id !== placeId) } : d
    ))
  }

  function setTravelForDay(dayId: string, travel: TravelSegment | null) {
    setDays(prev => prev.map(d => d.id === dayId ? { ...d, travel } : d))
  }

  function addIdea(tripId: string, place: PlaceEntry) {
    setIdeas(prev => ({ ...prev, [tripId]: [...(prev[tripId] ?? []), place] }))
  }

  function updateIdea(tripId: string, placeId: string, updates: Partial<PlaceEntry>) {
    setIdeas(prev => ({
      ...prev,
      [tripId]: (prev[tripId] ?? []).map(a => a.id === placeId ? { ...a, ...updates } : a),
    }))
  }

  function removeIdea(tripId: string, placeId: string) {
    setIdeas(prev => ({ ...prev, [tripId]: (prev[tripId] ?? []).filter(a => a.id !== placeId) }))
  }

  function scheduleIdea(tripId: string, placeId: string, dayId: string) {
    const idea = (ideas[tripId] ?? []).find(a => a.id === placeId)
    if (!idea) return
    addActivityToDay(dayId, { ...idea, id: uuid() })
    removeIdea(tripId, placeId)
  }

  function addLink(tripId: string, link: TripLink) {
    setLinks(prev => ({ ...prev, [tripId]: [...(prev[tripId] ?? []), link] }))
  }

  function removeLink(tripId: string, linkId: string) {
    setLinks(prev => ({ ...prev, [tripId]: (prev[tripId] ?? []).filter(l => l.id !== linkId) }))
  }

  function addBudgetItem(tripId: string, item: BudgetItem) {
    setBudgets(prev => {
      const existing = prev[tripId] ?? { currency: '£', items: [] }
      return { ...prev, [tripId]: { ...existing, items: [...existing.items, item] } }
    })
  }

  function removeBudgetItem(tripId: string, itemId: string) {
    setBudgets(prev => {
      const existing = prev[tripId] ?? { currency: '£', items: [] }
      return { ...prev, [tripId]: { ...existing, items: existing.items.filter(i => i.id !== itemId) } }
    })
  }

  function setBudgetCurrency(tripId: string, currency: string) {
    setBudgets(prev => {
      const existing = prev[tripId] ?? { currency, items: [] }
      return { ...prev, [tripId]: { ...existing, currency } }
    })
  }

  return (
    <TripView
      trip={currentTrip}
      allTrips={trips}
      allDays={days}
      currentTripId={currentTripId}
      days={currentDays}
      ideas={currentIdeas}
      links={currentLinks}
      budget={currentBudget}
      onSelectTrip={setCurrentTripId}
      onCreateTrip={createTrip}
      onDeleteTrip={deleteTrip}
      onSetTripEmoji={setTripEmoji}
      onAddDay={(date) => currentTripId && addDay(currentTripId, date)}
      onRemoveDay={(dayId) => currentTripId && removeDay(currentTripId, dayId)}
      onRenameCity={(old, n) => currentTripId && renameCity(currentTripId, old, n)}
      onUpdateDay={updateDay}
      onAddActivity={addActivityToDay}
      onUpdateActivity={updateActivityInDay}
      onRemoveActivity={removeActivityFromDay}
      onSetTravel={setTravelForDay}
      onAddIdea={(place) => currentTripId && addIdea(currentTripId, place)}
      onUpdateIdea={(id, updates) => currentTripId && updateIdea(currentTripId, id, updates)}
      onRemoveIdea={(id) => currentTripId && removeIdea(currentTripId, id)}
      onScheduleIdea={(placeId, dayId) => currentTripId && scheduleIdea(currentTripId, placeId, dayId)}
      onAddLink={(link) => currentTripId && addLink(currentTripId, link)}
      onRemoveLink={(linkId) => currentTripId && removeLink(currentTripId, linkId)}
      onAddBudgetItem={(item) => currentTripId && addBudgetItem(currentTripId, item)}
      onRemoveBudgetItem={(itemId) => currentTripId && removeBudgetItem(currentTripId, itemId)}
      onSetBudgetCurrency={(currency) => currentTripId && setBudgetCurrency(currentTripId, currency)}
    />
  )
}
