import { format, parseISO, startOfMonth, endOfMonth, getDay, eachDayOfInterval, differenceInDays } from 'date-fns'

export function formatDisplay(date: string): string {
  return format(parseISO(date), 'EEEE, d MMMM')
}

export function formatMonthYear(date: Date): string {
  return format(date, 'MMMM yyyy')
}

export function getCalendarGrid(month: Date): (string | null)[] {
  const start = startOfMonth(month)
  const end = endOfMonth(month)
  const days = eachDayOfInterval({ start, end })

  // Monday-based week
  let startDow = getDay(start) - 1
  if (startDow < 0) startDow = 6

  const grid: (string | null)[] = Array(startDow).fill(null)
  days.forEach(d => grid.push(format(d, 'yyyy-MM-dd')))
  while (grid.length % 7 !== 0) grid.push(null)
  return grid
}

export function getTripDateRange(dates: string[]): { startDate: string | null; endDate: string | null } {
  if (dates.length === 0) return { startDate: null, endDate: null }
  const sorted = [...dates].sort()
  return { startDate: sorted[0], endDate: sorted[sorted.length - 1] }
}

export function formatDateRange(startDate: string | null, endDate: string | null): string {
  if (!startDate) return 'No dates yet'
  if (!endDate || startDate === endDate) return format(parseISO(startDate), 'd MMM yyyy')
  const s = parseISO(startDate)
  const e = parseISO(endDate)
  if (s.getFullYear() === e.getFullYear()) {
    return `${format(s, 'd MMM')} – ${format(e, 'd MMM yyyy')}`
  }
  return `${format(s, 'd MMM yyyy')} – ${format(e, 'd MMM yyyy')}`
}

export function tripStatus(dates: string[]): 'planning' | 'upcoming' | 'ongoing' | 'past' | 'nodates' {
  if (dates.length === 0) return 'nodates'
  const sorted = [...dates].sort()
  const startDate = sorted[0]
  const endDate = sorted[sorted.length - 1]
  const today = format(new Date(), 'yyyy-MM-dd')
  if (today > endDate) return 'past'
  if (today >= startDate) return 'ongoing'
  const daysUntil = differenceInDays(parseISO(startDate), new Date())
  return daysUntil > 30 ? 'planning' : 'upcoming'
}
