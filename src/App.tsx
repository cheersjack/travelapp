import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { eachDayOfInterval, parseISO, format } from 'date-fns'
import { useStorage } from './hooks/useStorage'
import type { Trip, TripDay, PlaceEntry, TravelSegment, TripLink, BudgetItem, TripBudget, CityInput, Accommodation, PlanningLink } from './types'
import { assignCityColors, CITY_COLORS } from './utils/colors'
import { TripView } from './components/TripView'

export default function App() {
  const [trips, setTrips] = useStorage<Trip[]>('travel_trips', [])
  const [days, setDays] = useStorage<TripDay[]>('travel_days', [])
  const [ideas, setIdeas] = useStorage<Record<string, PlaceEntry[]>>('travel_ideas', {})
  const [links, setLinks] = useStorage<Record<string, TripLink[]>>('travel_links', {})
  const [budgets, setBudgets] = useStorage<Record<string, TripBudget>>('travel_budget', {})
  const [accommodations, setAccommodations] = useStorage<Record<string, Accommodation[]>>('travel_accommodations', {})
  const [planningLinks, setPlanningLinks] = useStorage<Record<string, PlanningLink[]>>('travel_planning', {})
  const [linkedLists, setLinkedLists] = useStorage<Record<string, string | null>>('travel_linked_lists', {})
  const [cityLinkedLists, setCityLinkedListsData] = useStorage<Record<string, Record<string, string | null>>>('travel_city_linked_lists', {})
  const [planningNotes, setPlanningNotes] = useStorage<Record<string, string>>('travel_planning_notes', {})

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
  const currentAccommodations = currentTripId ? (accommodations[currentTripId] ?? []) : []
  const currentPlanningLinks = currentTripId ? (planningLinks[currentTripId] ?? []) : []
  const currentPlanningNotes = currentTripId ? (planningNotes[currentTripId] ?? '') : ''
  const currentLinkedListId = currentTripId ? (linkedLists[currentTripId] ?? null) : null
  const currentCityLinkedLists = currentTripId ? (cityLinkedLists[currentTripId] ?? {}) : {}

  function createTrip(name: string, cityInputs: CityInput[], emoji: string) {
    const id = uuid()
    const cityNames = cityInputs.map(c => c.name)
    const cityColors = assignCityColors(cityNames)
    const cityLocations: Trip['cityLocations'] = {}
    cityInputs.forEach(c => {
      if (c.lat != null && c.lng != null) cityLocations[c.name] = { lat: c.lat, lng: c.lng }
    })
    const trip: Trip = { id, name, emoji, cities: cityNames, cityColors, cityLocations }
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

  function renameTrip(tripId: string, name: string) {
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, name } : t))
  }

  function setTripDates(tripId: string, startDate: string, endDate: string) {
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, startDate, endDate } : t))
  }

  function setCityDateRange(tripId: string, city: string, start: string, end: string) {
    // All trip mutations inside the functional updater so they read from current state
    setTrips(prev => prev.map(t => {
      if (t.id !== tripId) return t
      const allRanges = { ...(t.cityDateRanges ?? {}), [city]: { start, end } }
      const allStarts = Object.values(allRanges).map(r => r.start).sort()
      const allEnds = Object.values(allRanges).map(r => r.end).sort()
      const sortedCities = [...t.cities].sort((a, b) => {
        const sa = allRanges[a]?.start ?? ''
        const sb = allRanges[b]?.start ?? ''
        return sa.localeCompare(sb)
      })
      return {
        ...t,
        cities: sortedCities,
        cityDateRanges: allRanges,
        startDate: allStarts[0],
        endDate: allEnds[allEnds.length - 1],
      }
    }))

    const newDates = new Set(
      eachDayOfInterval({ start: parseISO(start), end: parseISO(end) })
        .map(d => format(d, 'yyyy-MM-dd'))
    )

    setDays(prev => {
      // Clear city from days that were in the old range but not the new range
      let updated = prev.map(d => {
        if (d.tripId !== tripId || d.city !== city) return d
        if (!newDates.has(d.date)) return { ...d, city: null }
        return d
      })
      // Create or update days in the new range
      for (const date of newDates) {
        const existing = updated.find(d => d.tripId === tripId && d.date === date)
        if (existing) {
          updated = updated.map(d => d.id === existing.id ? { ...d, city } : d)
        } else {
          updated = [...updated, { id: uuid(), tripId, date, city, activities: [], travel: [] }]
        }
      }
      return updated
    })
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

  function addCity(tripId: string, city: CityInput) {
    setTrips(prev => prev.map(t => {
      if (t.id !== tripId || t.cities.includes(city.name)) return t
      const usedColors = Object.values(t.cityColors)
      const nextColor = CITY_COLORS.find(c => !usedColors.includes(c)) ?? CITY_COLORS[t.cities.length % CITY_COLORS.length]
      const cityLocations = { ...t.cityLocations }
      if (city.lat != null && city.lng != null) cityLocations[city.name] = { lat: city.lat, lng: city.lng }
      return { ...t, cities: [...t.cities, city.name], cityColors: { ...t.cityColors, [city.name]: nextColor }, cityLocations }
    }))
  }

  function removeCity(tripId: string, cityName: string) {
    setTrips(prev => prev.map(t => {
      if (t.id !== tripId) return t
      const cities = t.cities.filter(c => c !== cityName)
      const cityColors = { ...t.cityColors }
      delete cityColors[cityName]
      const cityDateRanges = t.cityDateRanges ? { ...t.cityDateRanges } : undefined
      if (cityDateRanges) delete cityDateRanges[cityName]
      return { ...t, cities, cityColors, cityDateRanges }
    }))
    setDays(prev => prev.map(d =>
      d.tripId === tripId && d.city === cityName ? { ...d, city: null } : d
    ))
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

  function addTravelToDay(dayId: string, segment: TravelSegment) {
    setDays(prev => prev.map(d => d.id === dayId ? { ...d, travel: [...(Array.isArray(d.travel) ? d.travel : []), segment] } : d))
  }

  function removeTravelFromDay(dayId: string, segmentId: string) {
    setDays(prev => prev.map(d => d.id === dayId ? { ...d, travel: (Array.isArray(d.travel) ? d.travel : []).filter(t => t.id !== segmentId) } : d))
  }

  function updateTravelInDay(dayId: string, segmentId: string, updates: Partial<TravelSegment>) {
    setDays(prev => prev.map(d => d.id === dayId ? { ...d, travel: (Array.isArray(d.travel) ? d.travel : []).map(t => t.id === segmentId ? { ...t, ...updates } : t) } : d))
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

  function addAccommodation(tripId: string, item: Accommodation) {
    setAccommodations(prev => ({ ...prev, [tripId]: [...(prev[tripId] ?? []), item] }))
  }

  function removeAccommodation(tripId: string, itemId: string) {
    setAccommodations(prev => ({ ...prev, [tripId]: (prev[tripId] ?? []).filter(a => a.id !== itemId) }))
  }

  function setLinkedList(tripId: string, listId: string | null) {
    setLinkedLists(prev => ({ ...prev, [tripId]: listId }))
  }

  function setCityLinkedList(tripId: string, city: string, listId: string | null) {
    setCityLinkedListsData(prev => ({
      ...prev,
      [tripId]: { ...(prev[tripId] ?? {}), [city]: listId },
    }))
  }

  function dropPlaceToDay(tripId: string, date: string, place: import('./utils/supabase').ImportedPlace) {
    const existingDay = days.find(d => d.tripId === tripId && d.date === date)
    const dayId = existingDay?.id ?? uuid()
    if (!existingDay) {
      setDays(prev => [...prev, { id: dayId, tripId, date, city: null, activities: [], travel: [], notes: '' }])
    }
    const entry: PlaceEntry = {
      id: uuid(),
      name: place.name,
      address: place.address ?? '',
      notes: '',
      icon: '📍',
      lat: place.lat ?? undefined,
      lng: place.lng ?? undefined,
    }
    setDays(prev => prev.map(d => d.id === dayId ? { ...d, activities: [...d.activities, entry] } : d))
  }

  function addPlanningLink(tripId: string, link: PlanningLink) {
    setPlanningLinks(prev => ({ ...prev, [tripId]: [...(prev[tripId] ?? []), link] }))
  }

  function updatePlanningLinkTitle(tripId: string, linkId: string, title: string) {
    setPlanningLinks(prev => ({
      ...prev,
      [tripId]: (prev[tripId] ?? []).map(l => l.id === linkId ? { ...l, title } : l)
    }))
  }

  function removePlanningLink(tripId: string, linkId: string) {
    setPlanningLinks(prev => ({ ...prev, [tripId]: (prev[tripId] ?? []).filter(l => l.id !== linkId) }))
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
      onRenameTrip={renameTrip}
      onAddDay={(date) => currentTripId && addDay(currentTripId, date)}
      onRemoveDay={(dayId) => currentTripId && removeDay(currentTripId, dayId)}
      onRenameCity={(old, n) => currentTripId && renameCity(currentTripId, old, n)}
      onAddCity={(city) => currentTripId && addCity(currentTripId, city)}
      onRemoveCity={(name) => currentTripId && removeCity(currentTripId, name)}
      onUpdateDay={updateDay}
      onAddActivity={addActivityToDay}
      onUpdateActivity={updateActivityInDay}
      onRemoveActivity={removeActivityFromDay}
      onAddTravel={addTravelToDay}
      onRemoveTravel={removeTravelFromDay}
      onUpdateTravel={updateTravelInDay}
      onAddIdea={(place) => currentTripId && addIdea(currentTripId, place)}
      onUpdateIdea={(id, updates) => currentTripId && updateIdea(currentTripId, id, updates)}
      onRemoveIdea={(id) => currentTripId && removeIdea(currentTripId, id)}
      onScheduleIdea={(placeId, dayId) => currentTripId && scheduleIdea(currentTripId, placeId, dayId)}
      onAddLink={(link) => currentTripId && addLink(currentTripId, link)}
      onRemoveLink={(linkId) => currentTripId && removeLink(currentTripId, linkId)}
      onAddBudgetItem={(item) => currentTripId && addBudgetItem(currentTripId, item)}
      onRemoveBudgetItem={(itemId) => currentTripId && removeBudgetItem(currentTripId, itemId)}
      onSetBudgetCurrency={(currency) => currentTripId && setBudgetCurrency(currentTripId, currency)}
      accommodations={currentAccommodations}
      onAddAccommodation={(item) => currentTripId && addAccommodation(currentTripId, item)}
      onRemoveAccommodation={(itemId) => currentTripId && removeAccommodation(currentTripId, itemId)}
      planningLinks={currentPlanningLinks}
      onAddPlanningLink={(link) => currentTripId && addPlanningLink(currentTripId, link)}
      onRemovePlanningLink={(id) => currentTripId && removePlanningLink(currentTripId, id)}
      onUpdatePlanningLinkTitle={(id, title) => currentTripId && updatePlanningLinkTitle(currentTripId, id, title)}
      planningNotes={currentPlanningNotes}
      onPlanningNotesChange={(notes) => currentTripId && setPlanningNotes(prev => ({ ...prev, [currentTripId]: notes }))}
      linkedListId={currentLinkedListId}
      onSetLinkedList={(id) => currentTripId && setLinkedList(currentTripId, id)}
      cityLinkedLists={currentCityLinkedLists}
      onSetCityLinkedList={(city, id) => currentTripId && setCityLinkedList(currentTripId, city, id)}
      onDropPlaceToDay={(date, place) => currentTripId && dropPlaceToDay(currentTripId, date, place)}
      onSetTripDates={(start, end) => currentTripId && setTripDates(currentTripId, start, end)}
      onSetCityDateRange={(city, start, end) => currentTripId && setCityDateRange(currentTripId, city, start, end)}
    />
  )
}
