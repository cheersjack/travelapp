import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { format, parseISO } from 'date-fns'
import type { Trip, TripDay, PlaceEntry, TravelSegment, Accommodation } from '../types'
import { PlaceModal } from './PlaceModal'
import { CityAutocomplete } from './CityAutocomplete'
import type { ImportedList, ImportedPlace } from '../utils/supabase'

interface Props {
  trip: Trip
  city: string
  days: TripDay[]
  selectedPlaceId: string | null
  onSelectPlace: (id: string | null) => void
  onClose: () => void
  onAddActivity: (dayId: string, place: PlaceEntry) => void
  onUpdateActivity: (dayId: string, placeId: string, updates: Partial<PlaceEntry>) => void
  onRemoveActivity: (dayId: string, placeId: string) => void
  onAddTravel: (dayId: string, segment: TravelSegment) => void
  onRemoveTravel: (dayId: string, segmentId: string) => void
  onUpdateTravel: (dayId: string, segmentId: string, updates: Partial<TravelSegment>) => void
  onUpdateDay: (dayId: string, updates: Partial<TripDay>) => void
  accommodations: Accommodation[]
  onAddAccommodation: (item: Accommodation) => void
  onRemoveAccommodation: (itemId: string) => void
  selectedAccomId: string | null
  onSelectAccom: (id: string | null) => void
  budgetCurrency: string
  availableLists: ImportedList[]
  linkedListId: string | null
  onSetLinkedList: (id: string | null) => void
  importedPlaces: ImportedPlace[]
  showImportedOnMap: boolean
  onToggleImportedOnMap: () => void
}

const TRAVEL_TYPES: TravelSegment['type'][] = ['flight', 'train', 'car', 'ferry', 'other']
const TYPE_LABELS: Record<TravelSegment['type'], string> = {
  flight: '✈ Flight', train: '🚆 Train', car: '🚗 Car', ferry: '⛴ Ferry', other: '· Other',
}

function emptySegment(): TravelSegment {
  return { id: uuid(), type: 'flight', from: '', to: '', departureTime: '', arrivalTime: '', details: '', booked: false }
}

export function CityPanel({
  trip, city, days, selectedPlaceId, onSelectPlace, onClose,
  onAddActivity, onUpdateActivity, onRemoveActivity,
  onAddTravel, onRemoveTravel, onUpdateTravel, onUpdateDay,
  accommodations, onAddAccommodation, onRemoveAccommodation,
  selectedAccomId, onSelectAccom, budgetCurrency,
  availableLists, linkedListId, onSetLinkedList,
  importedPlaces, showImportedOnMap, onToggleImportedOnMap,
}: Props) {
  const [addingPlace, setAddingPlace] = useState(false)
  const [editingPlace, setEditingPlace] = useState<{ dayId: string, place: PlaceEntry } | null>(null)
  const [addingTravel, setAddingTravel] = useState(false)
  const [draftTravel, setDraftTravel] = useState<TravelSegment>(emptySegment)
  const [addingAccom, setAddingAccom] = useState(false)
  const [accomDesc, setAccomDesc] = useState('')
  const [accomLink, setAccomLink] = useState('')
  const [accomRate, setAccomRate] = useState('')
  const [accomLocation, setAccomLocation] = useState<{ name: string, lat: number, lng: number } | null>(null)

  function resetAccomForm() {
    setAccomDesc(''); setAccomLink(''); setAccomRate(''); setAccomLocation(null); setAddingAccom(false)
  }

  function submitAccom() {
    if (!accomDesc.trim()) return
    onAddAccommodation({ id: uuid(), city, description: accomDesc.trim(), link: accomLink.trim(), nightlyRate: accomRate.trim(), locationName: accomLocation?.name, lat: accomLocation?.lat, lng: accomLocation?.lng })
    resetAccomForm()
  }

  const color = trip.cityColors[city] ?? '#888'
  const range = trip.cityDateRanges?.[city]
  const sortedDays = [...days].sort((a, b) => a.date.localeCompare(b.date))
  const firstDay = sortedDays[0]

  const allTravel: { dayId: string, seg: TravelSegment }[] = sortedDays.flatMap(day =>
    (Array.isArray(day.travel) ? day.travel : []).map(seg => ({ dayId: day.id, seg }))
  )

  const allPlaces: { dayId: string, place: PlaceEntry }[] = sortedDays.flatMap(day =>
    day.activities.map(place => ({ dayId: day.id, place }))
  )

  function saveDraftTravel() {
    if (!firstDay) return
    onAddTravel(firstDay.id, { ...draftTravel, id: uuid() })
    setDraftTravel(emptySegment())
    setAddingTravel(false)
  }

  return (
    <div className="day-panel">
      {/* Header */}
      <div className="day-header">
        <div className="day-header-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: color, flexShrink: 0, display: 'inline-block' }} />
            <span className="day-date">{city}</span>
            {range && (
              <span style={{ fontSize: 13, color: 'var(--text-3)' }}>
                {format(parseISO(range.start), 'd MMM')} – {format(parseISO(range.end), 'd MMM')}
              </span>
            )}
          </div>
          <button className="modal-close" onClick={onClose} style={{ marginLeft: 'auto' }}>×</button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 20px 20px' }}>

        {/* Notes */}
        <div style={{ marginBottom: 24 }}>
          <div className="section-label" style={{ marginBottom: 6 }}>Notes</div>
          <textarea
            className="day-notes"
            placeholder="Notes…"
            value={firstDay?.notes ?? ''}
            onChange={e => firstDay && onUpdateDay(firstDay.id, { notes: e.target.value })}
          />
        </div>

        {/* Travel */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span className="section-label" style={{ marginBottom: 0 }}>Travel</span>
            {!addingTravel && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setAddingTravel(true); setDraftTravel(emptySegment()) }}>+ Add</button>
            )}
          </div>
          {allTravel.map(({ dayId, seg }) => (
            <div key={seg.id} className="travel-segment-card">
              <div className="travel-segment-header">
                <span className="travel-segment-type">{TYPE_LABELS[seg.type]}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                  <label className="travel-booked-toggle">
                    <input type="checkbox" checked={seg.booked} onChange={e => onUpdateTravel(dayId, seg.id, { booked: e.target.checked })} />
                    <span className={`travel-booked-label ${seg.booked ? 'booked' : ''}`}>{seg.booked ? 'Booked' : 'Unbooked'}</span>
                  </label>
                  <button className="icon-btn danger" onClick={() => onRemoveTravel(dayId, seg.id)}>×</button>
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
                <div><label>From</label><input type="text" placeholder="City or airport" value={draftTravel.from} onChange={e => setDraftTravel(d => ({ ...d, from: e.target.value }))} /></div>
                <div style={{ color: 'var(--text-3)', fontSize: 16, paddingBottom: 8, textAlign: 'center' }}>→</div>
                <div><label>To</label><input type="text" placeholder="City or airport" value={draftTravel.to} onChange={e => setDraftTravel(d => ({ ...d, to: e.target.value }))} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'end' }}>
                <div><label>Departure</label><input type="time" value={draftTravel.departureTime} onChange={e => setDraftTravel(d => ({ ...d, departureTime: e.target.value }))} /></div>
                <div style={{ color: 'var(--text-3)', fontSize: 16, paddingBottom: 8, textAlign: 'center' }}>→</div>
                <div><label>Arrival</label><input type="time" value={draftTravel.arrivalTime} onChange={e => setDraftTravel(d => ({ ...d, arrivalTime: e.target.value }))} /></div>
              </div>
              <div><label>Details</label><input type="text" placeholder="Flight number, booking ref…" value={draftTravel.details} onChange={e => setDraftTravel(d => ({ ...d, details: e.target.value }))} /></div>
              <div className="modal-actions" style={{ marginTop: 4 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setAddingTravel(false)}>Cancel</button>
                <button className="btn btn-primary btn-sm" onClick={saveDraftTravel}>Save</button>
              </div>
            </div>
          )}
        </div>

        {/* Accommodation */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span className="section-label" style={{ marginBottom: 0 }}>Accommodation</span>
            {!addingAccom && <button className="btn btn-ghost btn-sm" onClick={() => setAddingAccom(true)}>+ Add</button>}
          </div>

          {accommodations.map(accom => {
            const fullLink = accom.link ? (accom.link.startsWith('http') ? accom.link : `https://${accom.link}`) : null
            let domain = ''
            try { if (fullLink) domain = new URL(fullLink).hostname.replace('www.', '') } catch {}
            return (
              <div
                key={accom.id}
                className={`accom-item ${selectedAccomId === accom.id ? 'accom-item--selected' : ''}`}
                onClick={e => e.stopPropagation()}
                onMouseDown={() => accom.lat != null && onSelectAccom(selectedAccomId === accom.id ? null : accom.id)}
                style={{ cursor: accom.lat != null ? 'pointer' : 'default', marginLeft: 0 }}
              >
                <div className="accom-item-main">
                  <div className="accom-item-body">
                    <span className="accom-desc">{accom.description}</span>
                    {fullLink && domain && (
                      <div className="accom-link-preview">
                        <img src={`https://www.google.com/s2/favicons?sz=16&domain_url=${encodeURIComponent(fullLink)}`} width={12} height={12} alt="" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                        <span>{domain}</span>
                      </div>
                    )}
                    {accom.locationName && <div className="accom-location-tag">📍 {accom.locationName}</div>}
                  </div>
                  {accom.nightlyRate && <span className="accom-rate">{budgetCurrency}{accom.nightlyRate}/night</span>}
                </div>
                <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                  {fullLink && <a href={fullLink} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Open link">↗</a>}
                  <button className="icon-btn danger" onClick={() => onRemoveAccommodation(accom.id)}>×</button>
                </div>
              </div>
            )
          })}

          {addingAccom && (
            <div className="accom-form">
              <input type="text" placeholder="Description (e.g. Hotel Monterey)" value={accomDesc} onChange={e => setAccomDesc(e.target.value)} autoFocus onKeyDown={e => { if (e.key === 'Escape') resetAccomForm() }} />
              <div className="accom-form-row">
                <input type="text" placeholder="Link (optional)" value={accomLink} onChange={e => setAccomLink(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') resetAccomForm() }} />
                <input type="text" placeholder="Rate/night" className="accom-rate-input" value={accomRate} onChange={e => setAccomRate(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') resetAccomForm() }} />
              </div>
              <div style={{ position: 'relative' }}>
                {accomLocation ? (
                  <div className="accom-location-confirmed">
                    <span>📍 {accomLocation.name}</span>
                    <button className="icon-btn" onClick={() => setAccomLocation(null)}>×</button>
                  </div>
                ) : (
                  <CityAutocomplete placeholder="Search location (optional)…" types={['establishment', 'geocode']} onSelect={c => c.lat != null && c.lng != null ? setAccomLocation({ name: c.name, lat: c.lat, lng: c.lng }) : undefined} onCancel={() => {}} />
                )}
              </div>
              <div className="modal-actions" style={{ marginTop: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={resetAccomForm}>Cancel</button>
                <button className="btn btn-primary btn-sm" onClick={submitAccom} disabled={!accomDesc.trim()}>Add</button>
              </div>
            </div>
          )}
        </div>

        {/* Saved List */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="section-label" style={{ marginBottom: 0 }}>Saved List</span>
            {linkedListId && (
              <label className="saved-list-map-toggle" title="Show on map">
                <input type="checkbox" checked={showImportedOnMap} onChange={onToggleImportedOnMap} />
                <span>Map</span>
              </label>
            )}
          </div>
          <select
            className="saved-list-select"
            value={linkedListId ?? ''}
            onChange={e => onSetLinkedList(e.target.value || null)}
          >
            <option value="">— Select a list —</option>
            {availableLists.map(l => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
          {importedPlaces.length > 0 && (
            <div className="imported-places-list" style={{ marginTop: 8 }}>
              {importedPlaces.map(place => (
                <div
                  key={place.id}
                  className="imported-place-item"
                  draggable
                  onDragStart={e => e.dataTransfer.setData('application/json', JSON.stringify(place))}
                  title={place.address ?? place.name}
                >
                  <span className="imported-place-icon">📍</span>
                  <div className="imported-place-info">
                    <span className="imported-place-name">{place.name}</span>
                    {place.address && <span className="imported-place-addr">{place.address}</span>}
                  </div>
                  <span className="imported-place-drag-hint">⠿</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Places */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span className="section-label" style={{ marginBottom: 0 }}>Places</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setAddingPlace(true)}>+ Add</button>
          </div>
          {allPlaces.length > 0 && (
            <div className="activities-list">
              {allPlaces.map(({ dayId, place }) => {
                const isSelected = place.id === selectedPlaceId
                const hasPinned = place.lat != null
                return (
                  <div
                    key={place.id}
                    className={`activity-item ${isSelected ? 'activity-item--selected' : ''}`}
                    onClick={() => hasPinned && onSelectPlace(selectedPlaceId === place.id ? null : place.id)}
                    style={{ cursor: hasPinned ? 'pointer' : 'default' }}
                  >
                    <div className="activity-color-bar" style={{ background: color, minHeight: 16 }} />
                    <div className="activity-content">
                      <div className="activity-name">{place.name}</div>
                      {place.address && <div className="activity-address">{place.address}</div>}
                      {place.notes && <div className="activity-notes">{place.notes}</div>}
                    </div>
                    <div className="activity-actions" onClick={e => e.stopPropagation()}>
                      <button className="icon-btn" onClick={() => setEditingPlace({ dayId, place })} title="Edit">✎</button>
                      <button className="icon-btn danger" onClick={() => { onRemoveActivity(dayId, place.id); if (selectedPlaceId === place.id) onSelectPlace(null) }}>×</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {addingPlace && (
        <PlaceModal
          title="Add place"
          onClose={() => setAddingPlace(false)}
          onSave={place => { if (firstDay) onAddActivity(firstDay.id, place); setAddingPlace(false) }}
        />
      )}
      {editingPlace && (
        <PlaceModal
          title="Edit place"
          initial={editingPlace.place}
          onClose={() => setEditingPlace(null)}
          onSave={updates => { onUpdateActivity(editingPlace.dayId, editingPlace.place.id, updates); setEditingPlace(null) }}
        />
      )}
    </div>
  )
}
