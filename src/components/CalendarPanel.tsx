import { useState, useEffect, useMemo } from 'react'
import { parseISO, addMonths, subMonths, startOfMonth, getDay, eachDayOfInterval, format } from 'date-fns'
import type { Trip, TripDay } from '../types'
import { getCalendarGrid, formatMonthYear } from '../utils/dates'
import { CITY_COLORS } from '../utils/colors'
import type { ImportedPlace } from '../utils/supabase'

type GridItem = string | null | { divider: string }

function getCityForDate(date: string, trip: Trip): string | null {
  if (!trip.cityDateRanges) return null
  for (const [city, range] of Object.entries(trip.cityDateRanges)) {
    if (date >= range.start && date <= range.end) return city
  }
  return null
}

function buildTripGrid(startDate: string, endDate: string): GridItem[] {
  const start = parseISO(startDate)
  const end = parseISO(endDate)
  const allDays = eachDayOfInterval({ start, end })
  const result: GridItem[] = []

  // Leading nulls for first day's day-of-week (Mon = 0)
  let firstDow = getDay(start) - 1
  if (firstDow < 0) firstDow = 6
  for (let i = 0; i < firstDow; i++) result.push(null)

  let curMonth = start.getMonth()
  let curYear = start.getFullYear()

  for (const day of allDays) {
    if (day.getMonth() !== curMonth || day.getFullYear() !== curYear) {
      result.push({ divider: format(day, 'MMMM yyyy') })
      let dow = getDay(day) - 1
      if (dow < 0) dow = 6
      for (let i = 0; i < dow; i++) result.push(null)
      curMonth = day.getMonth()
      curYear = day.getFullYear()
    }
    result.push(format(day, 'yyyy-MM-dd'))
  }

  return result
}

interface Props {
  trip: Trip
  days: TripDay[]
  selectedDate: string | null
  onSelectDate: (date: string) => void
  onAddDay: (date: string) => void
  onDropPlace?: (date: string, place: ImportedPlace) => void
}

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function CalendarPanel({ trip, days, selectedDate, onSelectDate, onAddDay, onDropPlace }: Props) {
  const [dragOverDate, setDragOverDate] = useState<string | null>(null)
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    if (trip.startDate) return startOfMonth(parseISO(trip.startDate))
    const sorted = days.map(d => d.date).sort()
    return startOfMonth(sorted.length > 0 ? parseISO(sorted[0]) : new Date())
  })

  // Derive effective range: prefer cityDateRanges (always up-to-date), fall back to explicit trip dates
  const cityRangeValues = trip.cityDateRanges ? Object.values(trip.cityDateRanges) : []
  const effectiveStart = cityRangeValues.length > 0
    ? cityRangeValues.map(r => r.start).sort()[0]
    : trip.startDate
  const effectiveEnd = cityRangeValues.length > 0
    ? cityRangeValues.map(r => r.end).sort().reverse()[0]
    : trip.endDate

  useEffect(() => {
    if (effectiveStart) setViewMonth(startOfMonth(parseISO(effectiveStart)))
  }, [effectiveStart])

  const tripGrid = useMemo<GridItem[]>(
    () => effectiveStart && effectiveEnd ? buildTripGrid(effectiveStart, effectiveEnd) : [],
    [effectiveStart, effectiveEnd]
  )
  const hasTripDates = tripGrid.length > 0
  const dayMap = new Map(days.map(d => [d.date, d]))

  function renderCell(date: string, key: string) {
    const day = dayMap.get(date)
    const cityName = day?.city ?? getCityForDate(date, trip) ?? null
    const inTrip = !!day || !!cityName
    const isSelected = date === selectedDate
    const cityColor = cityName
      ? (trip.cityColors?.[cityName] || CITY_COLORS[Math.max(0, trip.cities.indexOf(cityName)) % CITY_COLORS.length])
      : null
    const hasTravel = day?.travel != null
    const canDrop = inTrip && !!day?.city
    const isDragOver = dragOverDate === date
    return (
      <div
        key={key}
        className={[
          'calendar-cell', 'calendar-cell--clickable',
          inTrip ? 'in-trip' : 'not-in-trip',
          isSelected ? 'selected' : '',
          !!day && !cityColor ? 'no-city' : '',
          isDragOver ? 'drag-over' : '',
        ].join(' ')}
        style={cityColor ? { background: isDragOver ? `${cityColor}44` : `${cityColor}22`, color: cityColor } : undefined}
        onClick={() => { if (inTrip) onSelectDate(date); else { onAddDay(date); onSelectDate(date) } }}
        onDragOver={canDrop ? e => { e.preventDefault(); setDragOverDate(date) } : undefined}
        onDragLeave={canDrop ? () => setDragOverDate(null) : undefined}
        onDrop={canDrop ? e => {
          e.preventDefault(); setDragOverDate(null)
          try { const p: ImportedPlace = JSON.parse(e.dataTransfer.getData('application/json')); onDropPlace?.(date, p) } catch {}
        } : undefined}
        title={inTrip ? (day?.city ?? 'Click to open') : 'Click to add this day'}
      >
        {parseInt(date.split('-')[2])}
        {hasTravel && <span className="travel-dot" />}
      </div>
    )
  }

  return (
    <div className="calendar-panel">
      {hasTripDates ? (
        <>
          <div className="calendar-nav" style={{ justifyContent: 'flex-start' }}>
            <span className="calendar-month-label">{formatMonthYear(startOfMonth(parseISO(trip.startDate!)))}</span>
          </div>
          <div className="calendar-grid">
            {DOW.map((d, i) => <div className="calendar-dow" key={i}>{d}</div>)}
            {tripGrid.map((item, i) => {
              if (item === null) return <div key={i} className="calendar-cell" />
              if (typeof item === 'object') return <div key={i} className="calendar-month-divider" />
              return renderCell(item, String(i))
            })}
          </div>
        </>
      ) : (
        <>
          <div className="calendar-nav">
            <button className="calendar-nav-btn" onClick={() => setViewMonth(m => subMonths(m, 1))}>‹</button>
            <span className="calendar-month-label">{formatMonthYear(viewMonth)}</span>
            <button className="calendar-nav-btn" onClick={() => setViewMonth(m => addMonths(m, 1))}>›</button>
          </div>
          <div className="calendar-grid">
            {DOW.map((d, i) => <div className="calendar-dow" key={i}>{d}</div>)}
            {getCalendarGrid(viewMonth).map((date, i) =>
              date ? renderCell(date, String(i)) : <div key={i} className="calendar-cell" />
            )}
          </div>
        </>
      )}
    </div>
  )
}
