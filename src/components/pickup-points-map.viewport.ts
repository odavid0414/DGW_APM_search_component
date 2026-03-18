import type { Map } from 'maplibre-gl'
import type { PickupPointBoundingBox } from '../interfaces/pickup-points-request'

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

export const createBoundingBoxFromMap = (map: Map): PickupPointBoundingBox => {
  const bounds = map.getBounds()

  return {
    southWest: {
      latitude: clamp(bounds.getSouth(), -90, 90),
      longitude: clamp(bounds.getWest(), -180, 180),
    },
    northEast: {
      latitude: clamp(bounds.getNorth(), -90, 90),
      longitude: clamp(bounds.getEast(), -180, 180),
    },
  }
}
