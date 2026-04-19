import { useState } from 'react'
import type { Trip, TripDay } from '../types'
import { tripStatus, formatDateRange, getTripDateRange } from '../utils/dates'
import { hexToRgba } from '../utils/colors'
import { NewTripModal } from './NewTripModal'

interface Props {
  trips: Trip[]
  days: TripDay[]
  onSelectTrip: (id: string) => void
  onCreateTrip: (name: string, cities: string[]) => void
  onDeleteTrip: (id: string) => void
}

export function TripsDashboard({ trips, days, onSelectTrip, onCreateTrip, onDeleteTrip }: Props) {
  const [showModal, setShowModal] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const statusLabel: Record<string, string> = {
    planning: 'Planning',
    upcoming: 'Upcoming',
    ongoing: 'Ongoing',
    past: 'Past',
    nodates: 'No dates',
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <span className="dashboard-title">My Trips</span>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="empty-state">
          <p>No trips yet. Start by creating one.</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New trip
          </button>
        </div>
      ) : (
        <div className="trips-grid">
          {trips.map(trip => {
            const tripDays = days.filter(d => d.tripId === trip.id)
            const tripDates = tripDays.map(d => d.date)
            const { startDate, endDate } = getTripDateRange(tripDates)
            const status = tripStatus(tripDates)
            const firstColor = trip.cityColors[trip.cities[0]] ?? '#ccc'

            return (
              <div
                key={trip.id}
                className="trip-card"
                onClick={() => onSelectTrip(trip.id)}
              >
                <div className="trip-card-accent" style={{ background: firstColor }} />
                <div className="trip-card-name">{trip.name}</div>
                <div className="trip-card-dates">{formatDateRange(startDate, endDate)}</div>
                <div className="trip-card-cities">
                  {trip.cities.map(city => (
                    <span
                      key={city}
                      className="city-chip"
                      style={{
                        background: hexToRgba(trip.cityColors[city] ?? '#ccc', 0.12),
                        color: trip.cityColors[city] ?? '#ccc',
                      }}
                    >
                      <span className="city-chip-dot" style={{ background: trip.cityColors[city] ?? '#ccc' }} />
                      {city}
                    </span>
                  ))}
                </div>
                <div className="trip-card-footer">
                  <span className={`status-badge status-${status}`}>
                    {statusLabel[status]}
                  </span>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={e => { e.stopPropagation(); setConfirmDelete(trip.id) }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && (
        <NewTripModal
          onClose={() => setShowModal(false)}
          onCreate={onCreateTrip}
        />
      )}

      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Delete trip?</span>
              <button className="modal-close" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-2)', marginBottom: 8 }}>
                This will permanently delete the trip, all its days, and ideas.
              </p>
              <div className="modal-actions">
                <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
                <button
                  className="btn btn-danger"
                  style={{ border: '1px solid #C2607A' }}
                  onClick={() => { onDeleteTrip(confirmDelete); setConfirmDelete(null) }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
