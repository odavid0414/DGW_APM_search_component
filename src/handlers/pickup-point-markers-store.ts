import type { PickupPointBoundingBox } from '../interfaces/pickup-points-request'
import type {
  PickupPointMarker,
  PickupPointMarkersCollection,
} from '../interfaces/pickup-points-response'

interface PickupPointMarkersStore {
  markersById: Map<string, PickupPointMarker>
  loadedPages: Set<number>
  totalCount: number
  lastPage: number
  perPage: number
}

const isMarkerInsideBoundingBox = (
  pickupPointMarker: PickupPointMarker,
  boundingBox: PickupPointBoundingBox,
): boolean => {
  return (
    pickupPointMarker.location.latitude >= boundingBox.southWest.latitude &&
    pickupPointMarker.location.latitude <= boundingBox.northEast.latitude &&
    pickupPointMarker.location.longitude >= boundingBox.southWest.longitude &&
    pickupPointMarker.location.longitude <= boundingBox.northEast.longitude
  )
}

export const createPickupPointMarkersStore = (): PickupPointMarkersStore => {
  return {
    markersById: new Map<string, PickupPointMarker>(),
    loadedPages: new Set<number>(),
    totalCount: 0,
    lastPage: 0,
    perPage: 0,
  }
}

export const upsertPickupPointMarkersCollection = (
  store: PickupPointMarkersStore,
  collection: PickupPointMarkersCollection | null,
) => {
  if (!collection) {
    return
  }

  collection.data.forEach((pickupPointMarker) => {
    store.markersById.set(pickupPointMarker.id, pickupPointMarker)
  })

  collection.loadedPages.forEach((pageNumber) => {
    store.loadedPages.add(pageNumber)
  })

  store.totalCount = Math.max(store.totalCount, collection.totalCount)
  store.lastPage = Math.max(store.lastPage, collection.lastPage)
  store.perPage = Math.max(store.perPage, collection.perPage)
}

export const createPickupPointMarkersViewportCollection = (
  store: PickupPointMarkersStore,
  boundingBox: PickupPointBoundingBox,
): PickupPointMarkersCollection | null => {
  if (store.markersById.size === 0) {
    return null
  }

  const visiblePickupPointMarkers = Array.from(store.markersById.values()).filter((pickupPointMarker) =>
    isMarkerInsideBoundingBox(pickupPointMarker, boundingBox),
  )

  return {
    data: visiblePickupPointMarkers,
    loadedCount: visiblePickupPointMarkers.length,
    totalCount: store.totalCount,
    loadedPages: Array.from(store.loadedPages).sort((left, right) => left - right),
    lastPage: store.lastPage,
    perPage: store.perPage,
  }
}
