import { useState, useEffect, useRef } from 'react'
import { v4 as uuid } from 'uuid'
import type { PlaceEntry } from '../types'
import { geocodeAddress, searchPlaces } from '../utils/geocode'
import type { PlaceSuggestion } from '../utils/geocode'

interface Props {
  title: string
  initial?: PlaceEntry
  onClose: () => void
  onSave: (place: PlaceEntry) => void
}

export function PlaceModal({ title, initial, onClose, onSave }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [address, setAddress] = useState(initial?.address ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [lat, setLat] = useState<number | undefined>(initial?.lat)
  const [lng, setLng] = useState<number | undefined>(initial?.lng)
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Close suggestions on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  function handleNameChange(value: string) {
    setName(value)
    // Clear auto-filled coords when user types freely
    setLat(undefined)
    setLng(undefined)

    if (timerRef.current) clearTimeout(timerRef.current)
    if (value.trim().length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    setSearching(true)
    timerRef.current = setTimeout(async () => {
      const results = await searchPlaces(value)
      setSuggestions(results)
      setShowSuggestions(results.length > 0)
      setSearching(false)
    }, 350)
  }

  function selectSuggestion(s: PlaceSuggestion) {
    setName(s.name)
    setAddress(s.shortAddress)
    setLat(s.lat)
    setLng(s.lng)
    setSuggestions([])
    setShowSuggestions(false)
  }

  const canSave = name.trim().length > 0

  async function handleSave() {
    if (!canSave || saving) return
    setSaving(true)
    let finalLat = lat
    let finalLng = lng
    // Geocode only if we don't already have coords from autocomplete
    if ((finalLat == null) && address.trim()) {
      const geo = await geocodeAddress(address.trim())
      if (geo) { finalLat = geo.lat; finalLng = geo.lng }
    }
    const place: PlaceEntry = {
      id: initial?.id ?? uuid(),
      name: name.trim(),
      address: address.trim(),
      notes: notes.trim(),
      lat: finalLat,
      lng: finalLng,
    }
    onSave(place)
    setSaving(false)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          {/* Name with autocomplete */}
          <div className="form-row" ref={wrapperRef} style={{ position: 'relative' }}>
            <label>Name</label>
            <input
              type="text"
              placeholder="Search for a place…"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              autoComplete="off"
              autoFocus
            />
            {searching && (
              <div className="autocomplete-status">Searching…</div>
            )}
            {showSuggestions && suggestions.length > 0 && (
              <div className="autocomplete-dropdown">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    className="autocomplete-item"
                    onMouseDown={() => selectSuggestion(s)}
                    type="button"
                  >
                    <span className="autocomplete-name">{s.name}</span>
                    <span className="autocomplete-context">{s.shortAddress}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Address — shown/editable, auto-filled by autocomplete */}
          <div className="form-row">
            <label>Location</label>
            <input
              type="text"
              placeholder="Address or area (optional)"
              value={address}
              onChange={e => { setAddress(e.target.value); setLat(undefined); setLng(undefined) }}
            />
            {lat != null && (
              <div className="pin-confirmed">
                <span className="pin-dot" /> Pin confirmed
              </div>
            )}
          </div>

          <div className="form-row">
            <label>Notes</label>
            <textarea
              placeholder="Any notes…"
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={!canSave || saving}
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
