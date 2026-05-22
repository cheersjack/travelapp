import { useState, useRef, useEffect } from 'react'
import { CityAutocomplete } from './CityAutocomplete'
import { v4 as uuid } from 'uuid'
import { differenceInDays, parseISO, format } from 'date-fns'
import { getTripDateRange, formatDateRange } from '../utils/dates'
import type { Trip, TripDay, BudgetItem, BudgetCategory, TripBudget, TravelSegment, Accommodation } from '../types'
import type { ImportedList, ImportedPlace } from '../utils/supabase'


const TRAVEL_LABELS: Record<TravelSegment['type'], string> = {
  flight: '✈ Flight',
  train: '🚆 Train',
  car: '🚗 Car',
  ferry: '⛴ Ferry',
  other: '· Other',
}

interface Props {
  trip: Trip
  days: TripDay[]
  budget: TripBudget
  onAddBudgetItem: (item: BudgetItem) => void
  onRemoveBudgetItem: (itemId: string) => void
  onSetBudgetCurrency: (currency: string) => void
  onRenameCity: (oldName: string, newName: string) => void
  onAddCity: (city: import('../types').CityInput) => void
  onRemoveCity: (name: string) => void
  onSelectDate: (date: string) => void
  accommodations: Accommodation[]
  onAddAccommodation: (item: Accommodation) => void
  onRemoveAccommodation: (itemId: string) => void
  selectedAccomId: string | null
  onSelectAccom: (id: string | null) => void
  availableLists: ImportedList[]
  linkedListId: string | null
  onSetLinkedList: (id: string | null) => void
  importedPlaces: ImportedPlace[]
  showImportedOnMap: boolean
  onToggleImportedOnMap: () => void
}

const BUDGET_CATEGORIES: { value: BudgetCategory; label: string }[] = [
  { value: 'flight',        label: 'Flight' },
  { value: 'accommodation', label: 'Accommodation' },
  { value: 'food',          label: 'Food' },
  { value: 'activities',    label: 'Activities' },
  { value: 'transport',     label: 'Transport' },
  { value: 'other',         label: 'Other' },
]

const CATEGORY_COLORS: Record<BudgetCategory, string> = {
  flight:        '#4B87C5',
  accommodation: '#8B6FBE',
  food:          '#E07B5C',
  activities:    '#5F9E74',
  transport:     '#C9963A',
  other:         '#A8A59F',
}

const CURRENCIES = ['£', '$', '€', '¥', 'A$', 'C$', 'CHF']

export function TripOverview({
  trip, days, budget,
  onAddBudgetItem, onRemoveBudgetItem, onSetBudgetCurrency,
  onRenameCity, onAddCity, onRemoveCity, onSelectDate,
  accommodations, onAddAccommodation, onRemoveAccommodation, selectedAccomId, onSelectAccom,
  availableLists, linkedListId, onSetLinkedList, importedPlaces, showImportedOnMap, onToggleImportedOnMap,
}: Props) {
  const [editingCity, setEditingCity] = useState<string | null>(null)
  const [editCityName, setEditCityName] = useState('')
  const [addingCity, setAddingCity] = useState(false)
  const cityEditRef = useRef<HTMLInputElement>(null)

  const [showBudget, setShowBudget] = useState(false)
  useEffect(() => {
    if (!selectedAccomId) return
    function handler() { onSelectAccom(null) }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [selectedAccomId, onSelectAccom])

  const [addingAccomFor, setAddingAccomFor] = useState<string | null>(null)
  const [accomDesc, setAccomDesc] = useState('')
  const [accomLink, setAccomLink] = useState('')
  const [accomRate, setAccomRate] = useState('')
  const [accomLocation, setAccomLocation] = useState<{ name: string, lat: number, lng: number } | null>(null)

  function resetAccomForm() {
    setAccomDesc(''); setAccomLink(''); setAccomRate(''); setAccomLocation(null); setAddingAccomFor(null)
  }

  function submitAccom(city: string) {
    if (!accomDesc.trim()) return
    onAddAccommodation({
      id: uuid(), city,
      description: accomDesc.trim(),
      link: accomLink.trim(),
      nightlyRate: accomRate.trim(),
      locationName: accomLocation?.name,
      lat: accomLocation?.lat,
      lng: accomLocation?.lng,
    })
    resetAccomForm()
  }
  const [budgetDesc, setBudgetDesc] = useState('')
  const [budgetCat, setBudgetCat] = useState<BudgetCategory>('flight')
  const [budgetAmt, setBudgetAmt] = useState('')

  const daysWithCity = days.filter(d => d.city !== null)
  const { startDate, endDate } = getTripDateRange(daysWithCity.map(d => d.date))
  const nights = startDate && endDate ? differenceInDays(parseISO(endDate), parseISO(startDate)) : 0
  const dateRange = formatDateRange(startDate, endDate)

  const travelDays = [...days]
    .filter(d => Array.isArray(d.travel) ? d.travel.length > 0 : d.travel != null)
    .sort((a, b) => a.date.localeCompare(b.date))

  // City breakdown: how many days assigned to each city
  const cityDayCount = trip.cities.reduce<Record<string, number>>((acc, city) => {
    acc[city] = days.filter(d => d.city === city).length
    return acc
  }, {})

  const total = budget.items.reduce((sum, i) => sum + i.amount, 0)

  function startEditCity(city: string) {
    setEditingCity(city)
    setEditCityName(city)
    setTimeout(() => cityEditRef.current?.select(), 0)
  }

  function commitEditCity() {
    const name = editCityName.trim()
    if (name && name !== editingCity) onRenameCity(editingCity!, name)
    setEditingCity(null)
  }

  function commitAddCity(city: import('../types').CityInput) {
    if (!trip.cities.includes(city.name)) onAddCity(city)
    setAddingCity(false)
  }

  function handleAddBudgetItem() {
    const amt = parseFloat(budgetAmt)
    if (!budgetDesc.trim() || isNaN(amt) || amt <= 0) return
    onAddBudgetItem({ id: uuid(), description: budgetDesc.trim(), category: budgetCat, amount: amt })
    setBudgetDesc('')
    setBudgetAmt('')
  }

  return (
    <div className="overview">
      {/* Trip summary */}
      <div className="overview-summary">
        <div className="overview-trip-name">{trip.name}</div>
        <div className="overview-meta">
          <span>{dateRange}</span>
          {nights > 0 && (
            <>
              <span className="overview-meta-dot">·</span>
              <span>{nights} night{nights !== 1 ? 's' : ''}</span>
            </>
          )}
        </div>
        <div className="overview-cities">
          {trip.cities.map((city, i) => (
            <span key={city} className="overview-city-tag">
              {editingCity === city ? (
                <input
                  ref={cityEditRef}
                  autoFocus
                  className="overview-city-edit"
                  style={{ borderColor: trip.cityColors[city], color: trip.cityColors[city] }}
                  value={editCityName}
                  onChange={e => setEditCityName(e.target.value)}
                  onBlur={commitEditCity}
                  onKeyDown={e => {
                    if (e.key === 'Enter') commitEditCity()
                    if (e.key === 'Escape') setEditingCity(null)
                  }}
                />
              ) : (
                <>
                  <span className="overview-city-dot" style={{ background: trip.cityColors[city] }} />
                  <span
                    className="overview-city-name"
                    onDoubleClick={() => startEditCity(city)}
                    title="Double-click to rename"
                  >

                    {city}
                  </span>
                  {cityDayCount[city] > 0 && (
                    <span className="overview-city-nights">{cityDayCount[city]}d</span>
                  )}
                  <button
                    className="overview-city-remove"
                    onClick={() => onRemoveCity(city)}
                    title="Remove city"
                  >
                    ×
                  </button>
                </>
              )}
              {i < trip.cities.length - 1 && editingCity !== city && (
                <span className="overview-city-arrow">→</span>
              )}
            </span>
          ))}
          {addingCity ? (
            <CityAutocomplete
              placeholder="Search city…"
              className="overview-city-add-input"
              autoFocus
              onSelect={commitAddCity}
              onCancel={() => setAddingCity(false)}
            />
          ) : (
            <button className="overview-city-add" onClick={() => setAddingCity(true)}>
              + city
            </button>
          )}
        </div>
      </div>

      {/* Travel summary */}
      {travelDays.length > 0 && (
        <div className="overview-section">
          <div className="overview-section-header">
            <span className="overview-section-title">Travel</span>
          </div>
          <div className="overview-travel-list">
            {travelDays.flatMap(day => {
              const segments = Array.isArray(day.travel) ? day.travel : day.travel ? [day.travel] : []
              return segments.map(t => (
                <div key={`${day.id}-${t.id}`} className="overview-travel-item" onDoubleClick={() => onSelectDate(day.date)} title="Double-click to open day">
                  <div className="overview-travel-date">{format(parseISO(day.date), 'd MMM')}</div>
                  <div className="overview-travel-type">{TRAVEL_LABELS[t.type]}</div>
                  {(t.from || t.to) && (
                    <div className="overview-travel-route">
                      <span>{t.from || '—'}</span>
                      {t.departureTime && <span className="overview-travel-time">{t.departureTime}</span>}
                      <span className="overview-travel-arrow">→</span>
                      <span>{t.to || '—'}</span>
                      {t.arrivalTime && <span className="overview-travel-time">{t.arrivalTime}</span>}
                    </div>
                  )}
                  {t.details && <div className="overview-travel-details">{t.details}</div>}
                  {'booked' in t && (
                    <span className={`travel-booked-badge ${t.booked ? 'booked' : ''}`}>{t.booked ? 'Booked' : 'Unbooked'}</span>
                  )}
                </div>
              ))
            })}
          </div>
        </div>
      )}

      {/* Accommodation */}
      <div className="overview-section">
        <div className="overview-section-header">
          <span className="overview-section-title">Accommodation</span>
        </div>
        {trip.cities.map(city => {
          const cityAccoms = accommodations.filter(a => a.city === city)
          const isAdding = addingAccomFor === city
          const color = trip.cityColors[city] ?? '#ccc'
          return (
            <div key={city} className="accom-city-group">
              <div className="accom-city-header">
                <span className="accom-city-dot" style={{ background: color }} />
                <span className="accom-city-name">{city}</span>
                {!isAdding && (
                  <button className="btn btn-ghost btn-sm" onClick={() => setAddingAccomFor(city)}>+ Add</button>
                )}
              </div>

              {cityAccoms.map(accom => {
                const fullLink = accom.link
                  ? (accom.link.startsWith('http') ? accom.link : `https://${accom.link}`)
                  : null
                let domain = ''
                try { if (fullLink) domain = new URL(fullLink).hostname.replace('www.', '') } catch {}
                return (
                  <div
                    key={accom.id}
                    className={`accom-item ${selectedAccomId === accom.id ? 'accom-item--selected' : ''}`}
                    onClick={e => e.stopPropagation()}
                    onMouseDown={() => accom.lat != null && onSelectAccom(selectedAccomId === accom.id ? null : accom.id)}
                    style={{ cursor: accom.lat != null ? 'pointer' : 'default' }}
                  >
                    <div className="accom-item-main">
                      <div className="accom-item-body">
                        <span className="accom-desc">{accom.description}</span>
                        {fullLink && domain && (
                          <div className="accom-link-preview">
                            <img
                              src={`https://www.google.com/s2/favicons?sz=16&domain_url=${encodeURIComponent(fullLink)}`}
                              width={12}
                              height={12}
                              alt=""
                              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />
                            <span>{domain}</span>
                          </div>
                        )}
                        {accom.locationName && (
                          <div className="accom-location-tag">📍 {accom.locationName}</div>
                        )}
                      </div>
                      {accom.nightlyRate && (
                        <span className="accom-rate">{budget.currency}{accom.nightlyRate}/night</span>
                      )}
                    </div>
                  <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                    {fullLink && (
                      <a href={fullLink} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Open link">↗</a>
                    )}
                    <button className="icon-btn danger" onClick={() => onRemoveAccommodation(accom.id)}>×</button>
                  </div>
                  </div>
                )
              })}

              {isAdding && (
                <div className="accom-form">
                  <input
                    type="text"
                    placeholder="Description (e.g. Hotel Monterey)"
                    value={accomDesc}
                    onChange={e => setAccomDesc(e.target.value)}
                    autoFocus
                    onKeyDown={e => { if (e.key === 'Escape') resetAccomForm() }}
                  />
                  <div className="accom-form-row">
                    <input
                      type="text"
                      placeholder="Link (optional)"
                      value={accomLink}
                      onChange={e => setAccomLink(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Escape') resetAccomForm() }}
                    />
                    <input
                      type="text"
                      placeholder="Rate/night"
                      className="accom-rate-input"
                      value={accomRate}
                      onChange={e => setAccomRate(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Escape') resetAccomForm() }}
                    />
                  </div>
                  <div style={{ position: 'relative' }}>
                    {accomLocation ? (
                      <div className="accom-location-confirmed">
                        <span>📍 {accomLocation.name}</span>
                        <button className="icon-btn" onClick={() => setAccomLocation(null)} title="Remove location">×</button>
                      </div>
                    ) : (
                      <CityAutocomplete
                        placeholder="Search location (optional)…"
                        types={['establishment', 'geocode']}
                        onSelect={c => c.lat != null && c.lng != null
                          ? setAccomLocation({ name: c.name, lat: c.lat, lng: c.lng })
                          : undefined
                        }
                        onCancel={() => {}}
                      />
                    )}
                  </div>
                  <div className="modal-actions" style={{ marginTop: 8 }}>
                    <button className="btn btn-ghost btn-sm" onClick={resetAccomForm}>Cancel</button>
                    <button className="btn btn-primary btn-sm" onClick={() => submitAccom(city)} disabled={!accomDesc.trim()}>Add</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Saved Lists */}
      <div className="overview-section">
        <div className="overview-section-header">
          <span className="overview-section-title">Saved List</span>
        </div>
        <div className="saved-list-row">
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
          {linkedListId && (
            <label className="saved-list-map-toggle" title="Show on map">
              <input type="checkbox" checked={showImportedOnMap} onChange={onToggleImportedOnMap} />
              <span>Map</span>
            </label>
          )}
        </div>
        {importedPlaces.length > 0 && (
          <div className="imported-places-list">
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

      {/* Budget */}
      <div className="overview-section">
        <div className="travel-toggle-row">
          <span className="section-label">Budget{total > 0 && !showBudget ? ` · ${budget.currency}${total.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}` : ''}</span>
          <label className="toggle-switch">
            <input type="checkbox" checked={showBudget} onChange={() => setShowBudget(v => !v)} />
            <span className="toggle-slider" />
          </label>
        </div>

        {showBudget && (
          <>
            {budget.items.length > 0 && (
              <div className="budget-list">
                {budget.items.map(item => (
                  <div key={item.id} className="budget-item">
                    <span
                      className="budget-cat-dot"
                      style={{ background: CATEGORY_COLORS[item.category] }}
                      title={item.category}
                    />
                    <span className="budget-desc">{item.description}</span>
                    <span
                      className="budget-cat-label"
                      style={{ color: CATEGORY_COLORS[item.category] }}
                    >
                      {BUDGET_CATEGORIES.find(c => c.value === item.category)?.label}
                    </span>
                    <span className="budget-amount">
                      {budget.currency}{item.amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                    </span>
                    <button className="icon-btn danger" onClick={() => onRemoveBudgetItem(item.id)} title="Remove">×</button>
                  </div>
                ))}
                <div className="budget-total-row">
                  <span>Total</span>
                  <span>{budget.currency}{total.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            )}

            <div className="budget-add-row">
              <select
                className="budget-cat-select"
                value={budgetCat}
                onChange={e => setBudgetCat(e.target.value as BudgetCategory)}
              >
                {BUDGET_CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <select
                className="currency-select"
                value={budget.currency}
                onChange={e => onSetBudgetCurrency(e.target.value)}
              >
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                type="text"
                className="budget-desc-input"
                placeholder="Description"
                value={budgetDesc}
                onChange={e => setBudgetDesc(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddBudgetItem()}
              />
              <input
                type="number"
                className="budget-amt-input"
                placeholder="0"
                min="0"
                value={budgetAmt}
                onChange={e => setBudgetAmt(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddBudgetItem()}
              />
              <button
                className="btn btn-ghost btn-sm"
                onClick={handleAddBudgetItem}
                disabled={!budgetDesc.trim() || !budgetAmt}
              >
                Add
              </button>
            </div>
          </>
        )}
      </div>

    </div>
  )
}
