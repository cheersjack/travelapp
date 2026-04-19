import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { differenceInDays, parseISO } from 'date-fns'
import { getTripDateRange, formatDateRange } from '../utils/dates'
import type { Trip, TripDay, TripLink, BudgetItem, BudgetCategory, TripBudget } from '../types'

interface Props {
  trip: Trip
  days: TripDay[]
  links: TripLink[]
  budget: TripBudget
  onAddLink: (link: TripLink) => void
  onRemoveLink: (linkId: string) => void
  onAddBudgetItem: (item: BudgetItem) => void
  onRemoveBudgetItem: (itemId: string) => void
  onSetBudgetCurrency: (currency: string) => void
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
  trip, days, links, budget,
  onAddLink, onRemoveLink, onAddBudgetItem, onRemoveBudgetItem, onSetBudgetCurrency,
}: Props) {
  const [linkLabel, setLinkLabel] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [showLinkForm, setShowLinkForm] = useState(false)

  const [budgetDesc, setBudgetDesc] = useState('')
  const [budgetCat, setBudgetCat] = useState<BudgetCategory>('flight')
  const [budgetAmt, setBudgetAmt] = useState('')

  const { startDate, endDate } = getTripDateRange(days.map(d => d.date))
  const nights = startDate && endDate ? differenceInDays(parseISO(endDate), parseISO(startDate)) : 0
  const dateRange = formatDateRange(startDate, endDate)

  // City breakdown: how many days assigned to each city
  const cityDayCount = trip.cities.reduce<Record<string, number>>((acc, city) => {
    acc[city] = days.filter(d => d.city === city).length
    return acc
  }, {})

  const total = budget.items.reduce((sum, i) => sum + i.amount, 0)

  function handleAddLink() {
    if (!linkLabel.trim() || !linkUrl.trim()) return
    let url = linkUrl.trim()
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url
    onAddLink({ id: uuid(), label: linkLabel.trim(), url })
    setLinkLabel('')
    setLinkUrl('')
    setShowLinkForm(false)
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
              <span
                className="overview-city-dot"
                style={{ background: trip.cityColors[city] }}
              />
              {city}
              {cityDayCount[city] > 0 && (
                <span className="overview-city-nights">{cityDayCount[city]}d</span>
              )}
              {i < trip.cities.length - 1 && (
                <span className="overview-city-arrow">→</span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Links */}
      <div className="overview-section">
        <div className="overview-section-header">
          <span className="overview-section-title">Links</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowLinkForm(v => !v)}>
            + Add
          </button>
        </div>

        {showLinkForm && (
          <div className="overview-link-form">
            <input
              type="text"
              placeholder="Label"
              value={linkLabel}
              onChange={e => setLinkLabel(e.target.value)}
              autoFocus
            />
            <input
              type="text"
              placeholder="URL"
              value={linkUrl}
              onChange={e => setLinkUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddLink()}
            />
            <button className="btn btn-primary btn-sm" onClick={handleAddLink}>Add</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowLinkForm(false)}>Cancel</button>
          </div>
        )}

        {links.length === 0 && !showLinkForm ? (
          <p className="overview-empty">No links yet</p>
        ) : (
          <div className="overview-links-grid">
            {links.map(link => (
              <div key={link.id} className="overview-link-card">
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="overview-link-label">
                  <span className="overview-link-favicon">
                    <img
                      src={`https://www.google.com/s2/favicons?sz=16&domain_url=${encodeURIComponent(link.url)}`}
                      alt=""
                      width={14}
                      height={14}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                  </span>
                  {link.label}
                </a>
                <button className="icon-btn danger" onClick={() => onRemoveLink(link.id)} title="Remove">×</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Budget */}
      <div className="overview-section">
        <div className="overview-section-header">
          <span className="overview-section-title">Budget</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select
              className="currency-select"
              value={budget.currency}
              onChange={e => onSetBudgetCurrency(e.target.value)}
            >
              {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span className="overview-budget-total">
              {budget.currency}{total.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Budget items */}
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

        {/* Add budget item */}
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
      </div>
    </div>
  )
}
