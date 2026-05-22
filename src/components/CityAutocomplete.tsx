import { useState, useRef, useEffect } from 'react'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import type { CityInput } from '../types'

interface Props {
  placeholder?: string
  className?: string
  autoFocus?: boolean
  types?: string[]
  onSelect: (city: CityInput) => void
  onCancel: () => void
}

export function CityAutocomplete({ placeholder = 'Search city…', className, autoFocus, types = ['(cities)'], onSelect, onCancel }: Props) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompletePrediction[]>([])
  const [show, setShow] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const mapDivRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const placesLib = useMapsLibrary('places')
  const autocompleteRef = useRef<google.maps.places.AutocompleteService | null>(null)
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null)

  useEffect(() => {
    if (!placesLib || !mapDivRef.current) return
    autocompleteRef.current = new placesLib.AutocompleteService()
    placesServiceRef.current = new placesLib.PlacesService(mapDivRef.current)
  }, [placesLib])

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShow(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  function handleChange(value: string) {
    setQuery(value)
    if (timerRef.current) clearTimeout(timerRef.current)
    if (value.trim().length < 2 || !autocompleteRef.current) {
      setSuggestions([])
      setShow(false)
      return
    }
    timerRef.current = setTimeout(() => {
      autocompleteRef.current!.getPlacePredictions(
        { input: value, types },
        (predictions, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
            setSuggestions(predictions.slice(0, 5))
            setShow(true)
          } else {
            setSuggestions([])
            setShow(false)
          }
        }
      )
    }, 300)
  }

  function selectPrediction(prediction: google.maps.places.AutocompletePrediction) {
    if (!placesServiceRef.current) return
    placesServiceRef.current.getDetails(
      { placeId: prediction.place_id, fields: ['name', 'geometry'] },
      (place, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && place?.geometry?.location) {
          const parts = prediction.description.split(',')
          onSelect({
            name: parts[0].trim(),
            lat: place.geometry!.location!.lat(),
            lng: place.geometry!.location!.lng(),
          })
        } else {
          onSelect({ name: prediction.description.split(',')[0].trim() })
        }
        setQuery('')
        setSuggestions([])
        setShow(false)
      }
    )
  }

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <div ref={mapDivRef} style={{ display: 'none' }} />
      <input
        className={className}
        placeholder={placeholder}
        value={query}
        autoFocus={autoFocus}
        onChange={e => handleChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') { onCancel(); setQuery(''); setShow(false) }
        }}
        autoComplete="off"
      />
      {show && suggestions.length > 0 && (
        <div className="autocomplete-dropdown">
          {suggestions.map(s => (
            <button
              key={s.place_id}
              className="autocomplete-item"
              onMouseDown={() => selectPrediction(s)}
              type="button"
            >
              <span className="autocomplete-name">{s.structured_formatting.main_text}</span>
              <span className="autocomplete-context">{s.structured_formatting.secondary_text}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
