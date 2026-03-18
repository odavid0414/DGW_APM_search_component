import type { Dispatch, SetStateAction } from 'react'
import { mergePickupPointMarkersCollections } from '../handlers/pickup-point-markers-collection'
import type { PickupPointsPageLoadState } from '../interfaces/pickup-points-page'
import type { PickupPointMarkersCollection } from '../interfaces/pickup-points-response'
import { normalizeSearchValue } from './pickup-points-area'

export const updateAreaCache = (
  areaCollectionsCache: Map<string, PickupPointMarkersCollection>,
  areaKey: string,
  collection: PickupPointMarkersCollection | null,
): PickupPointMarkersCollection | null => {
  if (!collection) {
    const cachedCollections = Array.from(areaCollectionsCache.values())

    return mergePickupPointMarkersCollections(...cachedCollections)
  }

  const previousCollection = areaCollectionsCache.get(areaKey)
  const nextCollection = mergePickupPointMarkersCollections(previousCollection, collection)

  if (nextCollection) {
    areaCollectionsCache.set(areaKey, nextCollection)
  }

  const cachedCollections = Array.from(areaCollectionsCache.values())

  return mergePickupPointMarkersCollections(...cachedCollections)
}

const createAreaReloadState = (
  currentState: PickupPointsPageLoadState,
): PickupPointsPageLoadState => {
  return {
    ...currentState,
    nearbyCollection: null,
    errorMessage: null,
    isInitialLoading: true,
    isBackgroundPending: false,
    isBackgroundLoading: false,
    isNearbyLoading: false,
  }
}

interface StartAreaReloadOptions {
  searchTerm: string
  setNearbyExpansionStep: Dispatch<SetStateAction<number>>
  setLoadState: Dispatch<SetStateAction<PickupPointsPageLoadState>>
  setActiveSearchValue: Dispatch<SetStateAction<string>>
}

export const startAreaReload = ({
  searchTerm,
  setNearbyExpansionStep,
  setLoadState,
  setActiveSearchValue,
}: StartAreaReloadOptions) => {
  const normalizedSearchTerm = normalizeSearchValue(searchTerm)

  setNearbyExpansionStep(0)
  setLoadState((currentState) => createAreaReloadState(currentState))
  setActiveSearchValue(normalizedSearchTerm)
}
