import type {
  PickupPointMarker,
  PickupPointMarkersCollection,
  PickupPointsMarkersPage,
} from '../interfaces/pickup-points-response'

export const createPickupPointMarkersCollection = (
  pickupPointPages: PickupPointsMarkersPage[],
): PickupPointMarkersCollection => {
  const markerMap = new Map<string, PickupPointMarker>()

  pickupPointPages.forEach((pickupPointPage) => {
    pickupPointPage.data.forEach((pickupPointMarker) => {
      markerMap.set(pickupPointMarker.id, pickupPointMarker)
    })
  })

  const lastPaginatorInfo = pickupPointPages.at(-1)?.paginatorInfo

  return {
    data: Array.from(markerMap.values()),
    loadedCount: markerMap.size,
    totalCount: lastPaginatorInfo?.total ?? markerMap.size,
    loadedPages: pickupPointPages.map((pickupPointPage) => pickupPointPage.paginatorInfo.currentPage),
    lastPage: lastPaginatorInfo?.lastPage ?? 0,
    perPage: lastPaginatorInfo?.perPage ?? 0,
  }
}

export const mergePickupPointMarkersCollections = (
  ...collections: Array<PickupPointMarkersCollection | null | undefined>
): PickupPointMarkersCollection | null => {
  const validCollections = collections.filter(
    (collection): collection is PickupPointMarkersCollection => Boolean(collection),
  )

  if (validCollections.length === 0) {
    return null
  }

  const markerMap = new Map<string, PickupPointMarker>()
  const loadedPages = new Set<number>()
  let totalCount = 0
  let lastPage = 0
  let perPage = 0

  validCollections.forEach((collection) => {
    collection.data.forEach((pickupPointMarker) => {
      markerMap.set(pickupPointMarker.id, pickupPointMarker)
    })

    collection.loadedPages.forEach((pageNumber) => {
      loadedPages.add(pageNumber)
    })
    totalCount = Math.max(totalCount, collection.totalCount)
    lastPage = Math.max(lastPage, collection.lastPage)
    perPage = Math.max(perPage, collection.perPage)
  })

  return {
    data: Array.from(markerMap.values()),
    loadedCount: markerMap.size,
    totalCount,
    loadedPages: Array.from(loadedPages).sort((left, right) => left - right),
    lastPage,
    perPage,
  }
}
