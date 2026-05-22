import { useState, useRef, useEffect } from 'react'
import type { Trip, TripDay, PlaceEntry, TravelSegment, TripLink, BudgetItem, TripBudget, Accommodation, PlanningLink } from '../types'
import { fetchLists, fetchPlacesForList, type ImportedList, type ImportedPlace } from '../utils/supabase'
import { hexToRgba } from '../utils/colors'
import { CalendarPanel } from './CalendarPanel'
import { DayPanel } from './DayPanel'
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
  linkedListId, onSetLinkedList, onDropPlaceToDay,
}: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
  const [selectedAccomId, setSelectedAccomId] = useState<string | null>(null)
  const [availableLists, setAvailableLists] = useState<ImportedList[]>([])
  const [importedPlaces, setImportedPlaces] = useState<ImportedPlace[]>([])
  const [showImportedOnMap, setShowImportedOnMap] = useState(true)

  // Load available lists once
  useEffect(() => {
    fetchLists().then(setAvailableLists)
  }, [])

  // Load places when linked list changes
  useEffect(() => {
    if (!linkedListId) { setImportedPlaces([]); return }
    fetchPlacesForList(linkedListId).then(setImportedPlaces)
  }, [linkedListId])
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

  return (
    <div className="trip-view">
      {/* Header — only shown when a trip is active */}
      {trip && (
        <div className="trip-header">
          <span className="trip-header-emoji">{trip.emoji || '✈️'}</span>
          <span className="trip-header-name">{trip.name}</span>
          <div className="trip-header-legend">
            {trip.cities.map(city => {
              const color = trip.cityColors[city] ?? '#ccc'
              if (editingCity === city) {
                return (
                  <input
                    key={city}
                    ref={editInputRef}
                    className="city-chip-edit"
                    style={{ borderColor: color, color }}
                    value={editCityName}
                    onChange={e => setEditCityName(e.target.value)}
                    onBlur={saveEditCity}
                    onKeyDown={e => {
                      if (e.key === 'Enter') saveEditCity()
                      if (e.key === 'Escape') setEditingCity(null)
                    }}
                  />
                )
              }
              return (
                <span
                  key={city}
                  className="city-chip city-chip--editable"
                  style={{ background: hexToRgba(color, 0.12), color }}
                  onClick={() => startEditCity(city)}
                  title="Click to rename"
                >
                  <span className="city-chip-dot" style={{ background: color }} />
                  {city}
                </span>
              )
            })}
          </div>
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
            ) : selectedDate ? (
              <DayPanel
                trip={trip}
                day={selectedDay}
                selectedPlaceId={selectedPlaceId}
                onSelectPlace={setSelectedPlaceId}
                onUpdateDay={onUpdateDay}
                onAddActivity={onAddActivity}
                onUpdateActivity={onUpdateActivity}
                onRemoveActivity={onRemoveActivity}
                onAddTravel={seg => selectedDay && onAddTravel(selectedDay.id, seg)}
                onRemoveTravel={id => selectedDay && onRemoveTravel(selectedDay.id, id)}
                onUpdateTravel={(id, u) => selectedDay && onUpdateTravel(selectedDay.id, id, u)}
                onClose={() => setSelectedDate(null)}
                onRemoveDay={() => {
                  if (selectedDay) { onRemoveDay(selectedDay.id); setSelectedDate(null) }
                }}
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
                accommodations={accommodations}
                onAddAccommodation={onAddAccommodation}
                onRemoveAccommodation={onRemoveAccommodation}
                selectedAccomId={selectedAccomId}
                onSelectAccom={setSelectedAccomId}
                availableLists={availableLists}
                linkedListId={linkedListId}
                onSetLinkedList={onSetLinkedList}
                importedPlaces={importedPlaces}
                showImportedOnMap={showImportedOnMap}
                onToggleImportedOnMap={() => setShowImportedOnMap(v => !v)}
              />
            )}
          </div>
          {trip && (
            <PlanningPanel
              planningLinks={planningLinks}
              onAdd={onAddPlanningLink}
              onRemove={onRemovePlanningLink}
              onUpdateTitle={onUpdatePlanningLinkTitle}
              notes={planningNotes}
              onNotesChange={onPlanningNotesChange}
            />
          )}
        </div>

        {/* Right: map */}
        <div className="trip-col" style={{ display: 'flex', flexDirection: 'column' }}>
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
        </div>
      </div>
    </div>
  )
}
