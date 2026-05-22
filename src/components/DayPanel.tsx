import { useState } from 'react'
import { v4 as uuid } from 'uuid'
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
  onAddTravel: (segment: TravelSegment) => void
  onRemoveTravel: (segmentId: string) => void
  onUpdateTravel: (segmentId: string, updates: Partial<TravelSegment>) => void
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

function emptySegment(): TravelSegment {
  return { id: uuid(), type: 'flight', from: '', to: '', departureTime: '', arrivalTime: '', details: '', booked: false }
}

export function DayPanel({
  trip, day, selectedPlaceId, onSelectPlace,
  onUpdateDay, onAddActivity, onUpdateActivity, onRemoveActivity,
  onAddTravel, onRemoveTravel, onUpdateTravel, onRemoveDay, onClose,
}: Props) {
  const [editingPlace, setEditingPlace] = useState<PlaceEntry | null>(null)
  const [addingPlace, setAddingPlace] = useState(false)
  const [addingTravel, setAddingTravel] = useState(false)
  const [draftTravel, setDraftTravel] = useState<TravelSegment>(emptySegment)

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
  const travels = Array.isArray(day.travel) ? day.travel : []

  function handleCityChange(city: string) {
    onUpdateDay(day!.id, { city: city || null })
  }

  function saveDraftTravel() {
    onAddTravel({ ...draftTravel, id: uuid() })
    setDraftTravel(emptySegment())
    setAddingTravel(false)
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
          <button className="btn btn-ghost btn-sm" onClick={() => { setAddingTravel(true); setDraftTravel(emptySegment()) }}>+ Add</button>
        </div>

        {/* Saved segments */}
        {travels.map(seg => (
          <div key={seg.id} className="travel-segment-card">
            <div className="travel-segment-header">
              <span className="travel-segment-type">{TYPE_LABELS[seg.type]}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                <label className="travel-booked-toggle" title={seg.booked ? 'Booked' : 'Not booked'}>
                  <input type="checkbox" checked={seg.booked} onChange={e => onUpdateTravel(seg.id, { booked: e.target.checked })} />
                  <span className={`travel-booked-label ${seg.booked ? 'booked' : ''}`}>{seg.booked ? 'Booked' : 'Unbooked'}</span>
                </label>
                <button className="icon-btn danger" onClick={() => onRemoveTravel(seg.id)}>×</button>
              </div>
            </div>
            {(seg.from || seg.to) && (
              <div className="travel-segment-route">
                <span>{seg.from || '—'}</span>
                {seg.departureTime && <span className="travel-segment-time">{seg.departureTime}</span>}
                <span style={{ color: 'var(--text-3)' }}>→</span>
                <span>{seg.to || '—'}</span>
                {seg.arrivalTime && <span className="travel-segment-time">{seg.arrivalTime}</span>}
              </div>
            )}
            {seg.details && <div className="travel-segment-details">{seg.details}</div>}
          </div>
        ))}

        {/* Add form */}
        {addingTravel && (
          <div className="travel-form">
            <div className="travel-type-row">
              {TRAVEL_TYPES.map(type => (
                <button key={type} className={`travel-type-btn ${draftTravel.type === type ? 'active' : ''}`} onClick={() => setDraftTravel(d => ({ ...d, type }))}>
                  {TYPE_LABELS[type]}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'end' }}>
              <div>
                <label>From</label>
                <input type="text" placeholder="City or airport" value={draftTravel.from} onChange={e => setDraftTravel(d => ({ ...d, from: e.target.value }))} />
              </div>
              <div style={{ color: 'var(--text-3)', fontSize: 16, paddingBottom: 8, textAlign: 'center' }}>→</div>
              <div>
                <label>To</label>
                <input type="text" placeholder="City or airport" value={draftTravel.to} onChange={e => setDraftTravel(d => ({ ...d, to: e.target.value }))} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'end' }}>
              <div>
                <label>Departure time</label>
                <input type="time" value={draftTravel.departureTime} onChange={e => setDraftTravel(d => ({ ...d, departureTime: e.target.value }))} />
              </div>
              <div style={{ color: 'var(--text-3)', fontSize: 16, paddingBottom: 8, textAlign: 'center' }}>→</div>
              <div>
                <label>Arrival time</label>
                <input type="time" value={draftTravel.arrivalTime} onChange={e => setDraftTravel(d => ({ ...d, arrivalTime: e.target.value }))} />
              </div>
            </div>
            <div>
              <label>Details</label>
              <input type="text" placeholder="Flight number, booking ref…" value={draftTravel.details} onChange={e => setDraftTravel(d => ({ ...d, details: e.target.value }))} />
            </div>
            <div className="modal-actions" style={{ marginTop: 4 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setAddingTravel(false)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={saveDraftTravel}>Save</button>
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
