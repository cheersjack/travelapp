import { useState, useRef, useEffect } from 'react'
import type { Trip, TripDay, PlaceEntry, TravelSegment, TripLink, BudgetItem, TripBudget, Accommodation, PlanningLink } from '../types'
import { fetchLists, fetchPlacesForList, type ImportedList, type ImportedPlace } from '../utils/supabase'
import { hexToRgba } from '../utils/colors'
import { CalendarPanel } from './CalendarPanel'
import { DayPanel } from './DayPanel'
import { CityPanel } from './CityPanel'
import { MapPanel } from './MapPanel'
import { IdeasPool } from './IdeasPool'
import { TripOverview } from './TripOverview'
import { TripSidebar } from './TripSidebar'
import { PlanningPanel } from './PlanningPanel'

interface Props {
  trip: Trip | null
  allTrips: Trip[]
  allDays: TripDay[]
  currentTripId: string | null
  days: TripDay[]
  ideas: PlaceEntry[]
  links: TripLink[]
  budget: TripBudget
  onSelectTrip: (id: string) => void
  onCreateTrip: (name: string, cities: import('../types').CityInput[], emoji: string) => void
  onDeleteTrip: (id: string) => void
  onSetTripEmoji: (tripId: string, emoji: string) => void
  onRenameTrip: (tripId: string, name: string) => void
  onAddDay: (date: string) => void
  onRemoveDay: (dayId: string) => void
  onRenameCity: (oldName: string, newName: string) => void
  onAddCity: (city: import('../types').CityInput) => void
  onRemoveCity: (name: string) => void
  onUpdateDay: (dayId: string, updates: Partial<TripDay>) => void
  onAddActivity: (dayId: string, place: PlaceEntry) => void
  onUpdateActivity: (dayId: string, placeId: string, updates: Partial<PlaceEntry>) => void
  onRemoveActivity: (dayId: string, placeId: string) => void
  onAddTravel: (dayId: string, segment: TravelSegment) => void
  onRemoveTravel: (dayId: string, segmentId: string) => void
  onUpdateTravel: (dayId: string, segmentId: string, updates: Partial<TravelSegment>) => void
  onAddIdea: (place: PlaceEntry) => void
  onUpdateIdea: (id: string, updates: Partial<PlaceEntry>) => void
  onRemoveIdea: (id: string) => void
  onScheduleIdea: (placeId: string, dayId: string) => void
  onAddLink: (link: TripLink) => void
  onRemoveLink: (linkId: string) => void
  onAddBudgetItem: (item: BudgetItem) => void
  onRemoveBudgetItem: (itemId: string) => void
  onSetBudgetCurrency: (currency: string) => void
  accommodations: Accommodation[]
  onAddAccommodation: (item: Accommodation) => void
  onRemoveAccommodation: (itemId: string) => void
  planningLinks: PlanningLink[]
  onAddPlanningLink: (link: PlanningLink) => void
  onRemovePlanningLink: (id: string) => void
  onUpdatePlanningLinkTitle: (id: string, title: string) => void
  planningNotes: string
  onPlanningNotesChange: (notes: string) => void
  linkedListId: string | null
  onSetLinkedList: (id: string | null) => void
  onDropPlaceToDay: (date: string, place: ImportedPlace) => void
  onSetTripDates: (startDate: string, endDate: string) => void
  onSetCityDateRange: (city: string, start: string, end: string) => void
  cityLinkedLists: Record<string, string | null>
  onSetCityLinkedList: (city: string, id: string | null) => void
}

export function TripView({
  trip, allTrips, allDays, currentTripId, days, ideas, links, budget,
  onSelectTrip, onCreateTrip, onDeleteTrip, onSetTripEmoji, onRenameTrip,
  onAddDay, onRemoveDay, onRenameCity,
  onUpdateDay, onAddActivity, onUpdateActivity, onRemoveActivity,
  onAddTravel, onRemoveTravel, onUpdateTravel, onAddIdea, onUpdateIdea, onRemoveIdea, onScheduleIdea,
  onAddLink, onRemoveLink, onAddBudgetItem, onRemoveBudgetItem, onSetBudgetCurrency,
  onAddCity, onRemoveCity,
  accommodations, onAddAccommodation, onRemoveAccommodation,
  planningLinks, onAddPlanningLink, onRemovePlanningLink, onUpdatePlanningLinkTitle,
  planningNotes, onPlanningNotesChange,
  linkedListId, onSetLinkedList, onDropPlaceToDay, onSetTripDates, onSetCityDateRange,
  cityLinkedLists, onSetCityLinkedList,
}: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
  const [selectedAccomId, setSelectedAccomId] = useState<string | null>(null)
  const [availableLists, setAvailableLists] = useState<ImportedList[]>([])
  const [importedPlaces, setImportedPlaces] = useState<ImportedPlace[]>([])
  const [showImportedOnMap, setShowImportedOnMap] = useState(true)
  const [rightColWidth, setRightColWidth] = useState(() => Math.round(window.innerWidth * 0.25))
  const rightColWidthRef = useRef(rightColWidth)

  // Load available lists once
  useEffect(() => {
    fetchLists().then(setAvailableLists)
  }, [])

  // Load places for the currently-viewed city's linked list (falls back to trip-level list)
  const selectedCityName = selectedDate ? days.find(d => d.date === selectedDate)?.city ?? null : null
  const activeCityListId = selectedCityName ? (cityLinkedLists[selectedCityName] ?? null) : null
  const activeListId = activeCityListId ?? linkedListId

  useEffect(() => {
    if (!activeListId) { setImportedPlaces([]); return }
    fetchPlacesForList(activeListId).then(setImportedPlaces)
  }, [activeListId])
  const [editingCity, setEditingCity] = useState<string | null>(null)
  const [editCityName, setEditCityName] = useState('')
  const editInputRef = useRef<HTMLInputElement>(null)

  const selectedDay = selectedDate ? days.find(d => d.date === selectedDate) ?? null : null

  // Reset day selection when switching trips
  const prevTripId = useRef(currentTripId)
  if (prevTripId.current !== currentTripId) {
    prevTripId.current = currentTripId
    if (selectedDate !== null) setSelectedDate(null)
    if (selectedPlaceId !== null) setSelectedPlaceId(null)
  }

  function handleSelectDate(date: string) {
    setSelectedDate(date)
    setSelectedPlaceId(null)
    setSelectedAccomId(null)
  }

  function handleAddDay(date: string) {
    onAddDay(date)
    setSelectedDate(date)
    setSelectedPlaceId(null)
  }

  function startEditCity(city: string) {
    setEditingCity(city)
    setEditCityName(city)
    setTimeout(() => editInputRef.current?.select(), 0)
  }

  function saveEditCity() {
    const newName = editCityName.trim()
    if (newName && newName !== editingCity && editingCity) {
      onRenameCity(editingCity, newName)
    }
    setEditingCity(null)
  }

  function onColResizeStart(e: React.MouseEvent) {
    e.preventDefault()
    const startX = e.clientX
    const startW = rightColWidthRef.current
    function onMove(ev: MouseEvent) {
      const delta = startX - ev.clientX
      const w = Math.min(800, Math.max(180, startW + delta))
      setRightColWidth(w)
      rightColWidthRef.current = w
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  return (
    <div className="trip-view">
      {/* Header — only shown when a trip is active */}
      {trip && (
        <div className="trip-header">
          <span className="trip-header-emoji">{trip.emoji || '✈️'}</span>
          <span className="trip-header-name">{trip.name}</span>
        </div>
      )}

      <div className="trip-columns">
        {/* Left: calendar (if trip selected) + trip sidebar */}
        <div className="trip-col trip-col--left">
          {trip && (
            <CalendarPanel
              key={trip.id}
              trip={trip}
              days={days}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              onAddDay={handleAddDay}
              onDropPlace={onDropPlaceToDay}
            />
          )}
          <TripSidebar
            trips={allTrips}
            allDays={allDays}
            currentTripId={currentTripId}
            onSelectTrip={id => { onSelectTrip(id); setSelectedDate(null) }}
            onCreateTrip={onCreateTrip}
            onSetEmoji={onSetTripEmoji}
            onDeleteTrip={onDeleteTrip}
            onRenameTrip={onRenameTrip}
          />
        </div>

        {/* Center: day detail or overview + always-on planning panel */}
        <div className="trip-col trip-col--center">
          <div className="trip-col-content">
            {!trip ? (
              <div className="day-empty">
                <span>Create or select a trip to get started</span>
              </div>
            ) : selectedDate && selectedDay?.city ? (
              <CityPanel
                trip={trip}
                city={selectedDay.city}
                days={days.filter(d => d.city === selectedDay!.city)}
                selectedPlaceId={selectedPlaceId}
                onSelectPlace={setSelectedPlaceId}
                onClose={() => setSelectedDate(null)}
                onAddActivity={onAddActivity}
                onUpdateActivity={onUpdateActivity}
                onRemoveActivity={onRemoveActivity}
                onAddTravel={onAddTravel}
                onRemoveTravel={onRemoveTravel}
                onUpdateTravel={onUpdateTravel}
                onUpdateDay={onUpdateDay}
                accommodations={accommodations.filter(a => a.city === selectedDay!.city)}
                onAddAccommodation={onAddAccommodation}
                onRemoveAccommodation={onRemoveAccommodation}
                selectedAccomId={selectedAccomId}
                onSelectAccom={setSelectedAccomId}
                budgetCurrency={budget.currency}
                availableLists={availableLists}
                linkedListId={activeCityListId}
                onSetLinkedList={id => onSetCityLinkedList(selectedDay!.city!, id)}
                importedPlaces={importedPlaces}
                showImportedOnMap={showImportedOnMap}
                onToggleImportedOnMap={() => setShowImportedOnMap(v => !v)}
              />
            ) : selectedDate && selectedDay ? (
              <DayPanel
                trip={trip}
                day={selectedDay}
                selectedPlaceId={selectedPlaceId}
                onSelectPlace={setSelectedPlaceId}
                onUpdateDay={onUpdateDay}
                onAddActivity={onAddActivity}
                onUpdateActivity={onUpdateActivity}
                onRemoveActivity={onRemoveActivity}
                onAddTravel={seg => onAddTravel(selectedDay.id, seg)}
                onRemoveTravel={id => onRemoveTravel(selectedDay.id, id)}
                onUpdateTravel={(id, u) => onUpdateTravel(selectedDay.id, id, u)}
                onClose={() => setSelectedDate(null)}
                onRemoveDay={() => { onRemoveDay(selectedDay.id); setSelectedDate(null) }}
              />
            ) : (
              <TripOverview
                trip={trip}
                days={days}
                budget={budget}
                onAddBudgetItem={onAddBudgetItem}
                onRemoveBudgetItem={onRemoveBudgetItem}
                onSetBudgetCurrency={onSetBudgetCurrency}
                onRenameCity={onRenameCity}
                onAddCity={onAddCity}
                onRemoveCity={onRemoveCity}
                onSelectDate={handleSelectDate}
                onSetTripDates={onSetTripDates}
                onSetCityDateRange={onSetCityDateRange}
              />
            )}
          </div>
        </div>

        {/* Resize handle between center and right */}
        <div className="col-resize-handle" onMouseDown={onColResizeStart} />

        {/* Right: map + planning panel */}
        <div className="trip-col" style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: rightColWidth, flexShrink: 0 }}>
          {trip ? (
            <MapPanel
              trip={trip}
              days={days}
              ideas={ideas}
              accommodations={accommodations}
              selectedDate={selectedDate}
              selectedPlaceId={selectedPlaceId}
              selectedAccomId={selectedAccomId}
              importedPlaces={showImportedOnMap ? importedPlaces : []}
            />
          ) : (
            <div style={{ flex: 1, background: 'var(--bg)' }} />
          )}
          {trip && (
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10 }}>
              <PlanningPanel
                planningLinks={planningLinks}
                onAdd={onAddPlanningLink}
                onRemove={onRemovePlanningLink}
                onUpdateTitle={onUpdatePlanningLinkTitle}
                notes={planningNotes}
                onNotesChange={onPlanningNotesChange}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
