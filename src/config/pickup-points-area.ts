import type { PickupPointBoundingBox, PickupPointLocation, PickupPointFilterInput } from '../interfaces/pickup-points-request'

export const BUDAPEST_BOUNDING_BOX: PickupPointBoundingBox = {
  southWest: {
    latitude: 47.35,
    longitude: 18.85,
  },
  northEast: {
    latitude: 47.62,
    longitude: 19.33,
  },
}

export const INITIAL_AREA_BOOTSTRAP_PAGE_SIZE = 500
export const NEXT_AREA_BOOTSTRAP_PAGE_SIZE = 300
export const SEARCH_INPUT_BOOTSTRAP_PAGE_SIZE = 100
export const AREA_BOOTSTRAP_PAGES = 2
export const BACKGROUND_MARKER_PAGE_SIZE = 300
export const AREA_LAT_RADIUS = 0.135
export const AREA_LONGITUDE_RADIUS = 0.24
export const IDLE_BACKGROUND_FETCH_DELAY_MS = 1000
export const IDLE_NEARBY_FETCH_DELAY_MS = 1200
export const MAX_NEARBY_EXPANSION_STEPS = 3

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

export const normalizeSearchValue = (value: string): string => value.trim()

export const createBoundingBoxKey = (boundingBox: PickupPointBoundingBox): string => {
  return [
    boundingBox.southWest.latitude.toFixed(4),
    boundingBox.southWest.longitude.toFixed(4),
    boundingBox.northEast.latitude.toFixed(4),
    boundingBox.northEast.longitude.toFixed(4),
  ].join(':')
}

export const createAreaCacheKey = (
  boundingBox: PickupPointBoundingBox,
  searchValue: string,
): string => {
  return `${normalizeSearchValue(searchValue)}|${createBoundingBoxKey(boundingBox)}`
}

export const createAreaFilters = (
  boundingBox: PickupPointBoundingBox,
  searchValue: string,
): PickupPointFilterInput => {
  const normalizedSearchValue = normalizeSearchValue(searchValue)

  if (normalizedSearchValue) {
    return {
      search: normalizedSearchValue,
    }
  }

  return {
    boundingBox,
  }
}

export const isLocationInsideBoundingBox = (
  location: PickupPointLocation,
  boundingBox: PickupPointBoundingBox,
): boolean => {
  return (
    location.latitude >= boundingBox.southWest.latitude &&
    location.latitude <= boundingBox.northEast.latitude &&
    location.longitude >= boundingBox.southWest.longitude &&
    location.longitude <= boundingBox.northEast.longitude
  )
}

export const createBoundingBoxAroundLocation = (
  location: PickupPointLocation,
): PickupPointBoundingBox => {
  return {
    southWest: {
      latitude: clamp(location.latitude - AREA_LAT_RADIUS, -90, 90),
      longitude: clamp(location.longitude - AREA_LONGITUDE_RADIUS, -180, 180),
    },
    northEast: {
      latitude: clamp(location.latitude + AREA_LAT_RADIUS, -90, 90),
      longitude: clamp(location.longitude + AREA_LONGITUDE_RADIUS, -180, 180),
    },
  }
}

export const expandBoundingBox = (
  boundingBox: PickupPointBoundingBox,
  expansionStep: number,
): PickupPointBoundingBox => {
  const centerLatitude = (boundingBox.southWest.latitude + boundingBox.northEast.latitude) / 2
  const centerLongitude = (boundingBox.southWest.longitude + boundingBox.northEast.longitude) / 2
  const latitudeHalfSpan =
    ((boundingBox.northEast.latitude - boundingBox.southWest.latitude) / 2) * (1 + expansionStep * 0.6)
  const longitudeHalfSpan =
    ((boundingBox.northEast.longitude - boundingBox.southWest.longitude) / 2) * (1 + expansionStep * 0.6)

  return {
    southWest: {
      latitude: clamp(centerLatitude - latitudeHalfSpan, -90, 90),
      longitude: clamp(centerLongitude - longitudeHalfSpan, -180, 180),
    },
    northEast: {
      latitude: clamp(centerLatitude + latitudeHalfSpan, -90, 90),
      longitude: clamp(centerLongitude + longitudeHalfSpan, -180, 180),
    },
  }
}
