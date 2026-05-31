import { useState, useRef, useEffect } from 'react'
import { CityAutocomplete } from './CityAutocomplete'
import { v4 as uuid } from 'uuid'
import { differenceInDays, parseISO, format } from 'date-fns'
import { getTripDateRange, formatDateRange } from '../utils/dates'
import type { Trip, TripDay, BudgetItem, BudgetCategory, TripBudget, TravelSegment } from '../types'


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
  onSetTripDates: (startDate: string, endDate: string) => void
  onSetCityDateRange: (city: string, start: string, end: string) => void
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
  onSetTripDates, onSetCityDateRange,
}: Props) {
  const [editingCity, setEditingCity] = useState<string | null>(null)
  const [editCityName, setEditCityName] = useState('')
  const [addingCity, setAddingCity] = useState(false)
  const cityEditRef = useRef<HTMLInputElement>(null)
  const [editingDates, setEditingDates] = useState(false)
  const [draftStart, setDraftStart] = useState('')
  const [draftEnd, setDraftEnd] = useState('')
  const [editingCityDates, setEditingCityDates] = useState<string | null>(null)
  const [cityDraftStart, setCityDraftStart] = useState('')
  const [cityDraftEnd, setCityDraftEnd] = useState('')
  const [cityDateError, setCityDateError] = useState<string | null>(null)

  const [showBudget, setShowBudget] = useState(() => localStorage.getItem('budget-expanded') === 'true')
  const [budgetDesc, setBudgetDesc] = useState('')
  const [budgetCat, setBudgetCat] = useState<BudgetCategory>('flight')
  const [budgetAmt, setBudgetAmt] = useState('')

  const startDate = trip.startDate ?? null
  const endDate = trip.endDate ?? null
  const nights = startDate && endDate ? differenceInDays(parseISO(endDate), parseISO(startDate)) : 0
  const dateRange = formatDateRange(startDate, endDate)

  const travelDays = [...days]
    .filter(d => Array.isArray(d.travel) ? d.travel.length > 0 : d.travel != null)
    .sort((a, b) => a.date.localeCompare(b.date))

  // Sort cities by effective start date (explicit range or earliest day)
  const sortedCities = [...trip.cities].sort((a, b) => {
    const sa = trip.cityDateRanges?.[a]?.start ?? days.filter(d => d.city === a).map(d => d.date).sort()[0] ?? ''
    const sb = trip.cityDateRanges?.[b]?.start ?? days.filter(d => d.city === b).map(d => d.date).sort()[0] ?? ''
    return sa.localeCompare(sb)
  })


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
        {editingDates ? (
          <div className="overview-date-editor">
            <input
              type="date"
              className="overview-date-input"
              value={draftStart}
              onChange={e => setDraftStart(e.target.value)}
              autoFocus
            />
            <span className="overview-meta-dot">–</span>
            <input
              type="date"
              className="overview-date-input"
              value={draftEnd}
              min={draftStart}
              onChange={e => setDraftEnd(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" onClick={() => {
              if (draftStart && draftEnd) onSetTripDates(draftStart, draftEnd)
              setEditingDates(false)
            }}>Set</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setEditingDates(false)}>Cancel</button>
          </div>
        ) : (
          <div
            className="overview-meta overview-meta--clickable"
            onClick={() => {
              setDraftStart(startDate ?? '')
              setDraftEnd(endDate ?? '')
              setEditingDates(true)
            }}
            title="Click to set trip dates"
          >
            <span>{dateRange}</span>
            {nights > 0 && (
              <>
                <span className="overview-meta-dot">·</span>
                <span>{nights} night{nights !== 1 ? 's' : ''}</span>
              </>
            )}
          </div>
        )}
        <div className="overview-city-list">
          {sortedCities.map(city => {
            const color = trip.cityColors[city] ?? '#ccc'
            const range = trip.cityDateRanges?.[city]
            const isEditingThisCity = editingCityDates === city
            return (
              <div key={city} className="overview-city-row">
                <span className="overview-city-dot" style={{ background: color }} />
                {editingCity === city ? (
                  <input
                    ref={cityEditRef}
                    autoFocus
                    className="overview-city-edit"
                    style={{ borderColor: color, color }}
                    value={editCityName}
                    onChange={e => setEditCityName(e.target.value)}
                    onBlur={commitEditCity}
                    onKeyDown={e => { if (e.key === 'Enter') commitEditCity(); if (e.key === 'Escape') setEditingCity(null) }}
                  />
                ) : (
                  <span className="overview-city-name" onDoubleClick={() => startEditCity(city)} title="Double-click to rename">{city}</span>
                )}
                {isEditingThisCity ? (
                  <div className="overview-date-editor" style={{ marginBottom: 0 }}>
                    <input type="date" className="overview-date-input" value={cityDraftStart} autoFocus onChange={e => { setCityDraftStart(e.target.value); setCityDateError(null) }} />
                    <span className="overview-meta-dot">–</span>
                    <input type="date" className="overview-date-input" value={cityDraftEnd} min={cityDraftStart} onChange={e => { setCityDraftEnd(e.target.value); setCityDateError(null) }} />
                    <button className="btn btn-primary btn-sm" onClick={() => {
                      if (!cityDraftStart || !cityDraftEnd) return
                      const clash = trip.cities.find(c => {
                        if (c === city) return false
                        const r = trip.cityDateRanges?.[c]
                        return r && cityDraftStart <= r.end && cityDraftEnd >= r.start
                      })
                      if (clash) { setCityDateError(`Overlaps with ${clash}`); return }
                      onSetCityDateRange(city, cityDraftStart, cityDraftEnd)
                      setEditingCityDates(null)
                      setCityDateError(null)
                    }}>Set</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setEditingCityDates(null); setCityDateError(null) }}>Cancel</button>
                    {cityDateError && <span className="city-date-error">{cityDateError}</span>}
                  </div>
                ) : (
                  <span
                    className="overview-city-date-range"
                    onClick={() => { setEditingCityDates(city); setCityDraftStart(range?.start ?? ''); setCityDraftEnd(range?.end ?? '') }}
                    title="Click to set dates"
                  >
                    {range
                      ? `${format(parseISO(range.start), 'd MMM')} – ${format(parseISO(range.end), 'd MMM')}`
                      : 'Set dates'
                    }
                  </span>
                )}
                <button className="overview-city-remove" onClick={() => onRemoveCity(city)}>×</button>
              </div>
            )
          })}
          {addingCity ? (
            <CityAutocomplete placeholder="Search city…" className="overview-city-add-input" autoFocus onSelect={commitAddCity} onCancel={() => setAddingCity(false)} />
          ) : (
            <button className="overview-city-add" onClick={() => setAddingCity(true)}>+ city</button>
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

      {/* Budget */}
      <div className="overview-section">
        <div className="travel-toggle-row">
          <span className="section-label">Budget{total > 0 && !showBudget ? ` · ${budget.currency}${total.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}` : ''}</span>
          <label className="toggle-switch">
            <input type="checkbox" checked={showBudget} onChange={() => setShowBudget(v => { localStorage.setItem('budget-expanded', String(!v)); return !v })} />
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
