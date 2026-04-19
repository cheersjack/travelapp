import { useState } from 'react'
import type { Trip, TripDay, PlaceEntry, TravelSegment } from '../types'
import { formatDisplay } from '../utils/dates'
import { PlaceModal } from './PlaceModal'

interface Props {
  trip: Trip
  day: TripDay | null
  selectedPlaceId: string | null
  onSelectPlace: (id: string | null) => void
  onUpdateDay: (dayId: string, updates: Partial<TripDay>) => void
  onAddActivity: (dayId: string, place: PlaceEntry) => void
  onUpdateActivity: (dayId: string, placeId: string, updates: Partial<PlaceEntry>) => void
  onRemoveActivity: (dayId: string, placeId: string) => void
  onSetTravel: (dayId: string, travel: TravelSegment | null) => void
  onRemoveDay: () => void
  onClose: () => void
}

const TRAVEL_TYPES: TravelSegment['type'][] = ['flight', 'train', 'car', 'ferry', 'other']
const TYPE_LABELS: Record<TravelSegment['type'], string> = {
  flight: '✈ Flight',
  train: '🚆 Train',
  car: '🚗 Car',
  ferry: '⛴ Ferry',
  other: '· Other',
}

export function DayPanel({
  trip, day, selectedPlaceId, onSelectPlace,
  onUpdateDay, onAddActivity, onUpdateActivity, onRemoveActivity, onSetTravel, onRemoveDay, onClose,
}: Props) {
  const [editingPlace, setEditingPlace] = useState<PlaceEntry | null>(null)
  const [addingPlace, setAddingPlace] = useState(false)

  if (!day) {
    return (
      <div className="day-panel">
        <div className="day-empty">
          <span>Select a day from the calendar</span>
        </div>
      </div>
    )
  }

  const cityColor = day.city ? trip.cityColors[day.city] : null
  const hasTravel = day.travel !== null

  function handleCityChange(city: string) {
    onUpdateDay(day!.id, { city: city || null })
  }

  function toggleTravel() {
    if (hasTravel) {
      onSetTravel(day!.id, null)
    } else {
      onSetTravel(day!.id, { type: 'flight', from: '', to: '', details: '' })
    }
  }

  function updateTravel(updates: Partial<TravelSegment>) {
    if (!day!.travel) return
    onSetTravel(day!.id, { ...day!.travel, ...updates })
  }

  function handlePlaceClick(placeId: string) {
    onSelectPlace(selectedPlaceId === placeId ? null : placeId)
  }

  return (
    <div className="day-panel">
      <div className="day-header">
        <div className="day-header-top">
          <div className="day-date">{formatDisplay(day.date)}</div>
          <button className="modal-close" onClick={onClose} title="Back to overview">×</button>
        </div>
        <div className="day-city-select">
          <div
            className="day-city-color"
            style={{ background: cityColor ?? 'var(--border-strong)' }}
          />
          <select value={day.city ?? ''} onChange={e => handleCityChange(e.target.value)}>
            <option value="">— No city —</option>
            {trip.cities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Day notes */}
      <div className="section-divider">
        <textarea
          className="day-notes"
          placeholder="Notes for the day…"
          value={day.notes ?? ''}
          onChange={e => onUpdateDay(day.id, { notes: e.target.value })}
        />
      </div>

      {/* Travel section */}
      <div className="section-divider">
        <div className="travel-toggle-row">
          <span className="section-label">Travel</span>
          <label className="toggle-switch">
            <input type="checkbox" checked={hasTravel} onChange={toggleTravel} />
            <span className="toggle-slider" />
          </label>
        </div>

        {hasTravel && day.travel && (
          <div className="travel-form">
            <div>
              <div className="travel-type-row">
                {TRAVEL_TYPES.map(type => (
                  <button
                    key={type}
                    className={`travel-type-btn ${day.travel!.type === type ? 'active' : ''}`}
                    onClick={() => updateTravel({ type })}
                  >
                    {TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label>From</label>
                <input
                  type="text"
                  placeholder="Departure"
                  value={day.travel.from}
                  onChange={e => updateTravel({ from: e.target.value })}
                />
              </div>
              <div>
                <label>To</label>
                <input
                  type="text"
                  placeholder="Arrival"
                  value={day.travel.to}
                  onChange={e => updateTravel({ to: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label>Details</label>
              <input
                type="text"
                placeholder="Flight number, booking ref, departure time…"
                value={day.travel.details}
                onChange={e => updateTravel({ details: e.target.value })}
              />
            </div>
          </div>
        )}
      </div>

      {/* Activities section */}
      <div>
        <div className="section-label">Places</div>
        {day.activities.length > 0 && (
          <div className="activities-list">
            {day.activities.map(place => {
              const isSelected = place.id === selectedPlaceId
              const hasPinned = place.lat != null
              return (
                <div
                  className={`activity-item ${isSelected ? 'activity-item--selected' : ''}`}
                  key={place.id}
                  onClick={() => hasPinned && handlePlaceClick(place.id)}
                  style={{ cursor: hasPinned ? 'pointer' : 'default' }}
                >
                  <div
                    className="activity-color-bar"
                    style={{ background: cityColor ?? 'var(--border-strong)', minHeight: 16 }}
                  />
                  <div className="activity-content">
                    <div className="activity-name">{place.name}</div>
                    {place.address && (
                      <div className="activity-address">{place.address}</div>
                    )}
                    {place.notes && (
                      <div className="activity-notes">{place.notes}</div>
                    )}
                  </div>
                  <div className="activity-actions" onClick={e => e.stopPropagation()}>
                    <button className="icon-btn" onClick={() => setEditingPlace(place)} title="Edit">✎</button>
                    <button
                      className="icon-btn danger"
                      onClick={() => {
                        onRemoveActivity(day!.id, place.id)
                        if (selectedPlaceId === place.id) onSelectPlace(null)
                      }}
                      title="Remove"
                    >
                      ×
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        <button
          className="btn btn-ghost btn-sm"
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={() => setAddingPlace(true)}
        >
          + Add place
        </button>
      </div>

      {/* Remove day */}
      <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
        <button className="btn btn-danger btn-sm" onClick={onRemoveDay}>
          Remove this day
        </button>
      </div>

      {addingPlace && (
        <PlaceModal
          title="Add place"
          onClose={() => setAddingPlace(false)}
          onSave={place => {
            onAddActivity(day.id, place)
            setAddingPlace(false)
          }}
        />
      )}

      {editingPlace && (
        <PlaceModal
          title="Edit place"
          initial={editingPlace}
          onClose={() => setEditingPlace(null)}
          onSave={updates => {
            onUpdateActivity(day.id, editingPlace.id, updates)
            setEditingPlace(null)
          }}
        />
      )}
    </div>
  )
}
