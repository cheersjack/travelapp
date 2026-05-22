import { useState, useRef } from 'react'
import { format } from 'date-fns'
import type { Trip, TripDay } from '../types'
import { getTripDateRange, formatDateRange } from '../utils/dates'
import { EmojiPicker } from './EmojiPicker'
import { NewTripModal } from './NewTripModal'

interface Props {
  trips: Trip[]
  allDays: TripDay[]
  currentTripId: string | null
  onSelectTrip: (id: string) => void
  onCreateTrip: (name: string, cities: import('../types').CityInput[], emoji: string) => void
  onSetEmoji: (tripId: string, emoji: string) => void
  onDeleteTrip: (id: string) => void
  onRenameTrip: (tripId: string, name: string) => void
}

function sortScore(startDate: string | null, endDate: string | null): [number, string] {
  const today = format(new Date(), 'yyyy-MM-dd')
  if (!startDate) return [2, '']                   // no dates
  if (today > endDate!) return [3, endDate!]        // past — sort descending (negate handled below)
  if (today >= startDate) return [0, startDate]     // ongoing
  return [1, startDate]                             // upcoming — soonest first
}

function sortedTrips(trips: Trip[], allDays: TripDay[]): Trip[] {
  return [...trips].sort((a, b) => {
    const aDates = allDays.filter(d => d.tripId === a.id).map(d => d.date).sort()
    const bDates = allDays.filter(d => d.tripId === b.id).map(d => d.date).sort()
    const { startDate: as, endDate: ae } = getTripDateRange(aDates)
    const { startDate: bs, endDate: be } = getTripDateRange(bDates)
    const [aSc, aKey] = sortScore(as, ae)
    const [bSc, bKey] = sortScore(bs, be)
    if (aSc !== bSc) return aSc - bSc
    // Within the same bucket:
    if (aSc === 3) return bKey.localeCompare(aKey) // past: most recent first
    return aKey.localeCompare(bKey)                // others: soonest first
  })
}

export function TripSidebar({
  trips, allDays, currentTripId, onSelectTrip, onCreateTrip, onSetEmoji, onDeleteTrip, onRenameTrip,
}: Props) {
  const [showModal, setShowModal] = useState(false)
  const [emojiPickerFor, setEmojiPickerFor] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const editRef = useRef<HTMLInputElement>(null)

  function startEdit(tripId: string, currentName: string, e: React.MouseEvent) {
    e.stopPropagation()
    setEditingId(tripId)
    setEditName(currentName)
    setTimeout(() => editRef.current?.select(), 0)
  }

  function commitEdit() {
    if (editingId && editName.trim()) onRenameTrip(editingId, editName.trim())
    setEditingId(null)
  }

  const ordered = sortedTrips(trips, allDays)

  return (
    <>
      <div className="trip-sidebar">
        <div className="trip-sidebar-list">
          {ordered.length === 0 && (
            <div className="trip-sidebar-empty">No trips yet</div>
          )}
          {ordered.map(trip => {
            const tripDays = allDays.filter(d => d.tripId === trip.id)
            const { startDate, endDate } = getTripDateRange(tripDays.map(d => d.date))
            const isActive = trip.id === currentTripId
            const accentColor = trip.cityColors[trip.cities[0]] ?? '#ccc'

            return (
              <div
                key={trip.id}
                className={`trip-sidebar-item ${isActive ? 'trip-sidebar-item--active' : 'trip-sidebar-item--inactive'}`}
                style={isActive ? { borderLeftColor: accentColor } : undefined}
                onClick={() => onSelectTrip(trip.id)}
              >
                <div className="trip-sidebar-emoji-wrap">
                  <button
                    className="trip-sidebar-emoji"
                    onClick={e => {
                      e.stopPropagation()
                      setEmojiPickerFor(emojiPickerFor === trip.id ? null : trip.id)
                    }}
                    title="Change emoji"
                  >
                    {trip.emoji || '✈️'}
                  </button>
                  {emojiPickerFor === trip.id && (
                    <div className="trip-sidebar-emoji-picker">
                      <EmojiPicker
                        onSelect={emoji => { onSetEmoji(trip.id, emoji); setEmojiPickerFor(null) }}
                        onClose={() => setEmojiPickerFor(null)}
                      />
                    </div>
                  )}
                </div>
                <div className="trip-sidebar-info">
                  {editingId === trip.id ? (
                    <input
                      ref={editRef}
                      className="trip-sidebar-name-input"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      onBlur={commitEdit}
                      onKeyDown={e => {
                        if (e.key === 'Enter') commitEdit()
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      onClick={e => e.stopPropagation()}
                    />
                  ) : (
                    <div
                      className="trip-sidebar-name"
                      onDoubleClick={e => startEdit(trip.id, trip.name, e)}
                      title="Double-click to rename"
                    >
                      {trip.name}
                    </div>
                  )}
                  <div className="trip-sidebar-dates">{formatDateRange(startDate, endDate)}</div>
                </div>
                <button
                  className="trip-sidebar-delete"
                  onClick={e => { e.stopPropagation(); setConfirmDelete(trip.id) }}
                  title="Delete trip"
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>

        <div className="trip-sidebar-footer">
          <button
            className="btn btn-ghost btn-sm"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => setShowModal(true)}
          >
            + New trip
          </button>
        </div>
      </div>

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
    </>
  )
}
