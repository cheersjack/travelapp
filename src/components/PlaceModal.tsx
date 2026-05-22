import { useState, useEffect, useRef } from 'react'
import { v4 as uuid } from 'uuid'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import type { PlaceEntry } from '../types'
import { searchPlacesGoogle } from '../utils/geocode'
import type { PlaceSuggestion } from '../utils/geocode'
import { PLACE_ICONS, DEFAULT_ICON } from '../utils/placeIcons'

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
  const [icon, setIcon] = useState(initial?.icon ?? DEFAULT_ICON)
  const [lat, setLat] = useState<number | undefined>(initial?.lat)
  const [lng, setLng] = useState<number | undefined>(initial?.lng)
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [searching, setSearching] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const mapDivRef = useRef<HTMLDivElement>(null)

  const placesLib = useMapsLibrary('places')
  const autocompleteServiceRef = useRef<google.maps.places.AutocompleteService | null>(null)
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null)

  useEffect(() => {
    if (!placesLib || !mapDivRef.current) return
    autocompleteServiceRef.current = new placesLib.AutocompleteService()
    placesServiceRef.current = new placesLib.PlacesService(mapDivRef.current)
  }, [placesLib])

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
    setLat(undefined)
    setLng(undefined)

    if (timerRef.current) clearTimeout(timerRef.current)
    if (value.trim().length < 2 || !autocompleteServiceRef.current || !placesServiceRef.current) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    setSearching(true)
    timerRef.current = setTimeout(async () => {
      const results = await searchPlacesGoogle(
        value,
        autocompleteServiceRef.current!,
        placesServiceRef.current!,
      )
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

  function handleSave() {
    if (!canSave) return
    const place: PlaceEntry = {
      id: initial?.id ?? uuid(),
      name: name.trim(),
      address: address.trim(),
      notes: notes.trim(),
      icon,
      lat,
      lng,
    }
    onSave(place)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      {/* Hidden div required by PlacesService */}
      <div ref={mapDivRef} style={{ display: 'none' }} />
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          <div className="form-row">
            <div className="place-icon-picker">
              {PLACE_ICONS.map(ic => (
                <button
                  key={ic}
                  type="button"
                  className={`place-icon-btn ${icon === ic ? 'selected' : ''}`}
                  onClick={() => setIcon(ic)}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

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
            {searching && <div className="autocomplete-status">Searching…</div>}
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
              disabled={!canSave}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
