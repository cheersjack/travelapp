import { useState } from 'react'
import { parseISO, addMonths, subMonths, startOfMonth } from 'date-fns'
import type { Trip, TripDay } from '../types'
import { getCalendarGrid, formatMonthYear } from '../utils/dates'

interface Props {
  trip: Trip
  days: TripDay[]
  selectedDate: string | null
  onSelectDate: (date: string) => void
  onAddDay: (date: string) => void
}

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function CalendarPanel({ trip, days, selectedDate, onSelectDate, onAddDay }: Props) {
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const sorted = days.map(d => d.date).sort()
    return startOfMonth(sorted.length > 0 ? parseISO(sorted[0]) : new Date())
  })

  const dayMap = new Map(days.map(d => [d.date, d]))
  const grid = getCalendarGrid(viewMonth)

  return (
    <div className="calendar-panel">
      <div className="calendar-nav">
        <button className="calendar-nav-btn" onClick={() => setViewMonth(m => subMonths(m, 1))}>‹</button>
        <span className="calendar-month-label">{formatMonthYear(viewMonth)}</span>
        <button className="calendar-nav-btn" onClick={() => setViewMonth(m => addMonths(m, 1))}>›</button>
      </div>

      <div className="calendar-grid">
        {DOW.map((d, i) => (
          <div className="calendar-dow" key={i}>{d}</div>
        ))}
        {grid.map((date, i) => {
          if (!date) return <div key={i} className="calendar-cell" />

          const day = dayMap.get(date)
          const inTrip = !!day
          const isSelected = date === selectedDate
          const cityColor = day?.city ? trip.cityColors[day.city] : null
          const hasTravel = day?.travel != null

          return (
            <div
              key={i}
              className={[
                'calendar-cell',
                'calendar-cell--clickable',
                inTrip ? 'in-trip' : 'not-in-trip',
                isSelected ? 'selected' : '',
                inTrip && !cityColor ? 'no-city' : '',
              ].join(' ')}
              style={cityColor ? { background: `${cityColor}22`, color: cityColor } : undefined}
              onClick={() => {
                if (inTrip) {
                  onSelectDate(date)
                } else {
                  onAddDay(date)
                  onSelectDate(date)
                }
              }}
              title={inTrip ? (day?.city ?? 'Click to open') : 'Click to add this day'}
            >
              {parseInt(date.split('-')[2])}
              {hasTravel && <span className="travel-dot" />}
            </div>
          )
        })}
      </div>
    </div>
  )
}
