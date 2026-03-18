import maplibregl from 'maplibre-gl'
import type { PickupPointMarker } from '../interfaces/pickup-points-response'

export const hasValidCoordinates = (pickupPointMarker: PickupPointMarker): boolean => {
  return (
    Number.isFinite(pickupPointMarker.location.latitude) &&
    pickupPointMarker.location.latitude >= -90 &&
    pickupPointMarker.location.latitude <= 90 &&
    Number.isFinite(pickupPointMarker.location.longitude) &&
    pickupPointMarker.location.longitude >= -180 &&
    pickupPointMarker.location.longitude <= 180
  )
}

export const createFeatureCollection = (pickupPointMarkers: PickupPointMarker[]) => {
  return {
    type: 'FeatureCollection' as const,
    features: pickupPointMarkers.filter(hasValidCoordinates).map((pickupPointMarker) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [pickupPointMarker.location.longitude, pickupPointMarker.location.latitude] as [
          number,
          number,
        ],
      },
      properties: {
        id: pickupPointMarker.id,
      },
    })),
  }
}

export const fitMapToPickupPointMarkers = (
  map: maplibregl.Map,
  pickupPointMarkers: PickupPointMarker[],
) => {
  const validPickupPointMarkers = pickupPointMarkers.filter(hasValidCoordinates)

  if (validPickupPointMarkers.length === 0) {
    return
  }

  if (validPickupPointMarkers.length === 1) {
    const pickupPointMarker = validPickupPointMarkers[0]

    map.flyTo({
      center: [pickupPointMarker.location.longitude, pickupPointMarker.location.latitude],
      zoom: 12,
      duration: 900,
      essential: true,
    })

    return
  }

  const bounds = validPickupPointMarkers.reduce((currentBounds, pickupPointMarker) => {
    currentBounds.extend([pickupPointMarker.location.longitude, pickupPointMarker.location.latitude])
    return currentBounds
  }, new maplibregl.LngLatBounds())

  map.fitBounds(bounds, {
    padding: 64,
    maxZoom: 12,
    duration: 900,
  })
}
