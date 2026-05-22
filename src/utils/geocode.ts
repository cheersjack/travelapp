export interface PlaceSuggestion {
  name: string
  shortAddress: string
  fullAddress: string
  lat: number
  lng: number
  placeId: string
}

export async function searchPlacesGoogle(
  query: string,
  autocompleteService: google.maps.places.AutocompleteService,
  placesService: google.maps.places.PlacesService,
): Promise<PlaceSuggestion[]> {
  if (query.trim().length < 2) return []

  return new Promise(resolve => {
    autocompleteService.getPlacePredictions(
      { input: query, types: ['establishment', 'geocode'] },
      (predictions, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !predictions) {
          resolve([])
          return
        }

        const results: PlaceSuggestion[] = []
        let pending = predictions.slice(0, 6).length

        predictions.slice(0, 6).forEach(prediction => {
          placesService.getDetails(
            { placeId: prediction.place_id, fields: ['name', 'geometry', 'formatted_address'] },
            (place, detailStatus) => {
              if (
                detailStatus === google.maps.places.PlacesServiceStatus.OK &&
                place?.geometry?.location
              ) {
                const parts = prediction.description.split(', ')
                results.push({
                  name: place.name ?? parts[0],
                  shortAddress: parts.slice(1, 3).join(', '),
                  fullAddress: prediction.description,
                  lat: place.geometry.location.lat(),
                  lng: place.geometry.location.lng(),
                  placeId: prediction.place_id,
                })
              }
              pending--
              if (pending === 0) resolve(results)
            }
          )
        })
      }
    )
  })
}
