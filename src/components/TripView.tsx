import { useState, useRef } from 'react'
import type { Trip, TripDay, PlaceEntry, TravelSegment, TripLink, BudgetItem, TripBudget } from '../types'
import { hexToRgba } from '../utils/colors'
import { CalendarPanel } from './CalendarPanel'
import { DayPanel } from './DayPanel'
import { MapPanel } from './MapPanel'
import { IdeasPool } from './IdeasPool'
import { TripOverview } from './TripOverview'
import { TripSidebar } from './TripSidebar'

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
  onCreateTrip: (name: string, cities: string[], emoji: string) => void
  onDeleteTrip: (id: string) => void
  onSetTripEmoji: (tripId: string, emoji: string) => void
  onAddDay: (date: string) => void
  onRemoveDay: (dayId: string) => void
  onRenameCity: (oldName: string, newName: string) => void
  onUpdateDay: (dayId: string, updates: Partial<TripDay>) => void
  onAddActivity: (dayId: string, place: PlaceEntry) => void
  onUpdateActivity: (dayId: string, placeId: string, updates: Partial<PlaceEntry>) => void
  onRemoveActivity: (dayId: string, placeId: string) => void
  onSetTravel: (dayId: string, travel: TravelSegment | null) => void
  onAddIdea: (place: PlaceEntry) => void
  onUpdateIdea: (id: string, updates: Partial<PlaceEntry>) => void
  onRemoveIdea: (id: string) => void
  onScheduleIdea: (placeId: string, dayId: string) => void
  onAddLink: (link: TripLink) => void
  onRemoveLink: (linkId: string) => void
  onAddBudgetItem: (item: BudgetItem) => void
  onRemoveBudgetItem: (itemId: string) => void
  onSetBudgetCurrency: (currency: string) => void
}

export function TripView({
  trip, allTrips, allDays, currentTripId, days, ideas, links, budget,
  onSelectTrip, onCreateTrip, onDeleteTrip, onSetTripEmoji,
  onAddDay, onRemoveDay, onRenameCity,
  onUpdateDay, onAddActivity, onUpdateActivity, onRemoveActivity,
  onSetTravel, onAddIdea, onUpdateIdea, onRemoveIdea, onScheduleIdea,
  onAddLink, onRemoveLink, onAddBudgetItem, onRemoveBudgetItem, onSetBudgetCurrency,
}: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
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
          />
        </div>

        {/* Center: day detail or overview */}
        <div className="trip-col">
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
              onSetTravel={onSetTravel}
              onClose={() => setSelectedDate(null)}
              onRemoveDay={() => {
                if (selectedDay) { onRemoveDay(selectedDay.id); setSelectedDate(null) }
              }}
            />
          ) : (
            <TripOverview
              trip={trip}
              days={days}
              links={links}
              budget={budget}
              onAddLink={onAddLink}
              onRemoveLink={onRemoveLink}
              onAddBudgetItem={onAddBudgetItem}
              onRemoveBudgetItem={onRemoveBudgetItem}
              onSetBudgetCurrency={onSetBudgetCurrency}
            />
          )}
        </div>

        {/* Right: map + ideas */}
        <div className="trip-col" style={{ display: 'flex', flexDirection: 'column' }}>
          {trip ? (
            <>
              <MapPanel
                trip={trip}
                days={days}
                ideas={ideas}
                selectedDate={selectedDate}
                selectedPlaceId={selectedPlaceId}
              />
              <IdeasPool
                ideas={ideas}
                selectedDay={selectedDay}
                onAddIdea={onAddIdea}
                onUpdateIdea={onUpdateIdea}
                onRemoveIdea={onRemoveIdea}
                onScheduleIdea={(placeId) =>
                  selectedDay && onScheduleIdea(placeId, selectedDay.id)
                }
              />
            </>
          ) : (
            <div style={{ flex: 1, background: 'var(--bg)' }} />
          )}
        </div>
      </div>
    </div>
  )
}
