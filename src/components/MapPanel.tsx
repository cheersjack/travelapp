import { useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'
import type { Trip, TripDay, PlaceEntry } from '../types'

interface Props {
  trip: Trip
  days: TripDay[]
  ideas: PlaceEntry[]
  selectedDate: string | null
  selectedPlaceId: string | null
}

interface MarkerData {
  placeId: string
  lat: number
  lng: number
  name: string
  color: string
  isSelectedDay: boolean
  isSelectedPlace: boolean
  isIdea: boolean
}

function FitBounds({ tripId, markers }: { tripId: string, markers: MarkerData[] }) {
  const map = useMap()

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      map.invalidateSize()
      if (markers.length === 0) {
        map.setView([20, 0], 2)
      } else if (markers.length === 1) {
        map.setView([markers[0].lat, markers[0].lng], 13)
      } else {
        const lats = markers.map(m => m.lat)
        const lngs = markers.map(m => m.lng)
        map.fitBounds(
          [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]],
          { padding: [40, 40], maxZoom: 15 }
        )
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [tripId, markers.length, map])

  return null
}

function FlyToSelected({ markers, selectedPlaceId }: { markers: MarkerData[], selectedPlaceId: string | null }) {
  const map = useMap()

  useEffect(() => {
    if (!selectedPlaceId) return
    const marker = markers.find(m => m.placeId === selectedPlaceId)
    if (!marker) return
    map.flyTo([marker.lat, marker.lng], Math.max(map.getZoom(), 14), { duration: 0.6 })
  }, [selectedPlaceId, map, markers])

  return null
}

export function MapPanel({ trip, days, ideas, selectedDate, selectedPlaceId }: Props) {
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
        isSelectedDay: false,
        isSelectedPlace: false,
        isIdea: true,
      })
    }
  })

  return (
    <div className="map-container" style={{ flex: 1, minHeight: 0 }}>
      <MapContainer
        center={[48.8566, 2.3522]}
        zoom={4}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />
        <FitBounds tripId={trip.id} markers={markers} />
        <FlyToSelected markers={markers} selectedPlaceId={selectedPlaceId} />
        {markers.map((m, i) => {
          let radius = 6
          let fillOpacity = 0.45
          let weight = 1
          let strokeColor = m.color

          if (m.isSelectedPlace) {
            radius = 10
            fillOpacity = 0.95
            weight = 2.5
            strokeColor = '#fff'
          } else if (m.isSelectedDay) {
            radius = 7
            fillOpacity = 0.75
            weight = 1.5
          } else if (m.isIdea) {
            radius = 5
            fillOpacity = 0
            weight = 1.5
          }

          return (
            <CircleMarker
              key={i}
              center={[m.lat, m.lng]}
              radius={radius}
              pathOptions={{
                color: strokeColor,
                fillColor: m.color,
                fillOpacity,
                weight,
                dashArray: m.isIdea ? '4 3' : undefined,
              }}
            >
              <Tooltip>{m.name}</Tooltip>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </div>
  )
}
