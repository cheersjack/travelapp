import { useEffect, useRef } from 'react'
import { Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps'
import type { Trip, TripDay, PlaceEntry, Accommodation } from '../types'
import { DEFAULT_ICON } from '../utils/placeIcons'
import type { ImportedPlace } from '../utils/supabase'

interface Props {
  trip: Trip
  days: TripDay[]
  ideas: PlaceEntry[]
  accommodations: Accommodation[]
  selectedDate: string | null
  selectedPlaceId: string | null
  selectedAccomId: string | null
  importedPlaces?: ImportedPlace[]
}

interface MarkerData {
  placeId: string
  lat: number
  lng: number
  name: string
  color: string
  icon?: string
  isSelectedDay: boolean
  isSelectedPlace: boolean
  isIdea: boolean
}

function MapController({ tripId, cityPositions, markers, selectedDate, selectedCityLocation, selectedPlaceId, selectedAccomPosition }: {
  tripId: string
  cityPositions: { lat: number, lng: number }[]
  markers: MarkerData[]
  selectedDate: string | null
  selectedCityLocation: { lat: number, lng: number } | null
  selectedPlaceId: string | null
  selectedAccomPosition: { lat: number, lng: number } | null
}) {
  const map = useMap()
  const prevSelectedPlaceId = useRef(selectedPlaceId)

  useEffect(() => {
    if (!map) return
    if (cityPositions.length === 1) {
      map.setCenter(cityPositions[0])
      map.setZoom(11)
    } else if (cityPositions.length > 1) {
      const bounds = new google.maps.LatLngBounds()
      cityPositions.forEach(p => bounds.extend(p))
      map.fitBounds(bounds, 80)
    } else {
      map.setCenter({ lat: 20, lng: 0 })
      map.setZoom(2)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId])

  useEffect(() => {
    if (!map) return
    if (!selectedDate) {
      if (cityPositions.length === 1) {
        map.setCenter(cityPositions[0])
        map.setZoom(11)
      } else if (cityPositions.length > 1) {
        const bounds = new google.maps.LatLngBounds()
        cityPositions.forEach(p => bounds.extend(p))
        map.fitBounds(bounds, 80)
      }
    } else if (selectedCityLocation) {
      map.panTo(selectedCityLocation)
      map.setZoom(13)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate])

  useEffect(() => {
    if (!map || !selectedPlaceId || selectedPlaceId === prevSelectedPlaceId.current) return
    prevSelectedPlaceId.current = selectedPlaceId
    const marker = markers.find(m => m.placeId === selectedPlaceId)
    if (marker) map.panTo({ lat: marker.lat, lng: marker.lng })
  }, [selectedPlaceId, map, markers])

  useEffect(() => {
    if (!map || !selectedAccomPosition) return
    map.panTo(selectedAccomPosition)
  }, [selectedAccomPosition, map])

  // Disable clicking on POIs (visual removal requires a Cloud Console Map ID with POIs turned off)
  useEffect(() => {
    if (!map) return
    map.setOptions({ clickableIcons: false })
  }, [map])

  return null
}

function MarkerPin({ marker }: { marker: MarkerData }) {
  const isSelected = marker.isSelectedPlace
  const isIdea = marker.isIdea
  const icon = marker.icon ?? DEFAULT_ICON

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 5,
      transform: 'translateY(-50%)',
      pointerEvents: 'none',
    }}>
      <span style={{
        fontSize: isSelected ? 20 : 16,
        lineHeight: 1,
        filter: isIdea ? 'grayscale(0.5) opacity(0.6)' : undefined,
        flexShrink: 0,
      }}>
        {icon}
      </span>
      <span style={{
        background: isSelected ? '#1A1917' : 'rgba(255,255,255,0.92)',
        color: isSelected ? '#fff' : '#1A1917',
        fontSize: 11,
        fontWeight: 500,
        fontFamily: 'inherit',
        padding: '2px 7px',
        borderRadius: 20,
        boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
        whiteSpace: 'nowrap',
        maxWidth: 130,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        opacity: isIdea ? 0.8 : 1,
        border: isIdea ? '1px dashed #A8A59F' : 'none',
      }}>
        {marker.name}
      </span>
    </div>
  )
}

export function MapPanel({ trip, days, ideas, accommodations, selectedDate, selectedPlaceId, selectedAccomId, importedPlaces = [] }: Props) {
  const markers: MarkerData[] = []

  days.forEach(day => {
    const color = day.city ? (trip.cityColors[day.city] ?? '#888') : '#888'
    const isSelectedDay = day.date === selectedDate
    day.activities.forEach(place => {
      if (place.lat != null && place.lng != null) {
        markers.push({
          placeId: place.id,
          lat: place.lat,
          lng: place.lng,
          name: place.name,
          color,
          icon: place.icon,
          isSelectedDay,
          isSelectedPlace: place.id === selectedPlaceId,
          isIdea: false,
        })
      }
    })
  })

  ideas.forEach(idea => {
    if (idea.lat != null && idea.lng != null) {
      markers.push({
        placeId: idea.id,
        lat: idea.lat,
        lng: idea.lng,
        name: idea.name,
        color: '#A8A59F',
        icon: idea.icon,
        isSelectedDay: false,
        isSelectedPlace: false,
        isIdea: true,
      })
    }
  })

  const accomMarkers = accommodations.filter(a => a.lat != null && a.lng != null).map(a => ({
    id: a.id,
    lat: a.lat!,
    lng: a.lng!,
    name: a.description,
    color: trip.cityColors[a.city] ?? '#888',
  }))

  const cityMarkers = trip.cities
    .filter(city => trip.cityLocations?.[city])
    .map(city => ({
      city,
      color: trip.cityColors[city] ?? '#888',
      ...trip.cityLocations[city],
    }))

  const cityPositions = cityMarkers.map(c => ({ lat: c.lat, lng: c.lng }))

  const selectedDay = selectedDate ? days.find(d => d.date === selectedDate) ?? null : null
  const selectedCityLocation = selectedDay?.city
    ? (trip.cityLocations?.[selectedDay.city] ?? null)
    : null

  return (
    <div className="map-container" style={{ flex: 1, minHeight: 0 }}>
      <Map
        style={{ width: '100%', height: '100%' }}
        defaultCenter={{ lat: 20, lng: 0 }}
        defaultZoom={2}
        mapId="2dcb66371d05cd8cf29198da"
        gestureHandling="greedy"
        disableDefaultUI={false}
        zoomControl={true}
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={false}
        clickableIcons={false}
      >
        <MapController
          tripId={trip.id}
          cityPositions={cityPositions}
          markers={markers}
          selectedDate={selectedDate}
          selectedCityLocation={selectedCityLocation}
          selectedPlaceId={selectedPlaceId}
          selectedAccomPosition={selectedAccomId ? (accomMarkers.find(a => a.id === selectedAccomId) ?? null) : null}
        />
        {accomMarkers.map(a => {
          const isSelected = a.id === selectedAccomId
          return (
            <AdvancedMarker key={`accom-${a.id}`} position={{ lat: a.lat, lng: a.lng }}>
              <div title={a.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, pointerEvents: 'none' }}>
                <div style={{
                  width: isSelected ? 28 : 20,
                  height: isSelected ? 28 : 20,
                  borderRadius: 4,
                  background: a.color,
                  opacity: isSelected ? 1 : 0.75,
                  border: isSelected ? '3px solid white' : '2px solid white',
                  boxShadow: isSelected ? `0 0 0 2px ${a.color}, 0 2px 6px rgba(0,0,0,0.4)` : '0 1px 3px rgba(0,0,0,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: isSelected ? 14 : 11,
                }}>🏨</div>
                {isSelected && (
                  <span style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: a.color,
                    background: 'rgba(255,255,255,0.9)',
                    padding: '1px 5px',
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                    maxWidth: 120,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>{a.name}</span>
                )}
              </div>
            </AdvancedMarker>
          )
        })}
        {markers.map((m, i) => (
          <AdvancedMarker key={i} position={{ lat: m.lat, lng: m.lng }}>
            <MarkerPin marker={m} />
          </AdvancedMarker>
        ))}
        {importedPlaces.filter(p => p.lat != null && p.lng != null).map(p => (
          <AdvancedMarker key={`imported-${p.id}`} position={{ lat: p.lat!, lng: p.lng! }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, transform: 'translateY(-50%)', pointerEvents: 'none' }}>
              <span style={{ fontSize: 14, lineHeight: 1, flexShrink: 0 }}>⭐</span>
              <span style={{
                background: 'rgba(255,255,255,0.9)',
                color: '#1A1917',
                fontSize: 10,
                fontWeight: 500,
                fontFamily: 'inherit',
                padding: '2px 6px',
                borderRadius: 20,
                boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                border: '1px solid #e0d97f',
                whiteSpace: 'nowrap',
                maxWidth: 120,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>{p.name}</span>
            </div>
          </AdvancedMarker>
        ))}
      </Map>
    </div>
  )
}
