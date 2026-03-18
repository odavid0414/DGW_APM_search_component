import { useEffect, useMemo, useRef, useState } from 'react'
import {
  getPickupPointsRequestStatus,
  getSelectedPickupPointText,
} from '../config/pickup-points-page'
import {
  startAreaReload,
  updateAreaCache,
} from '../config/pickup-points-page-state'
import {
  AREA_BOOTSTRAP_PAGES,
  BACKGROUND_MARKER_PAGE_SIZE,
  BUDAPEST_BOUNDING_BOX,
  createAreaCacheKey,
  createAreaFilters,
  createBoundingBoxAroundLocation,
  expandBoundingBox,
  IDLE_BACKGROUND_FETCH_DELAY_MS,
  IDLE_NEARBY_FETCH_DELAY_MS,
  INITIAL_AREA_BOOTSTRAP_PAGE_SIZE,
  isLocationInsideBoundingBox,
  MAX_NEARBY_EXPANSION_STEPS,
  NEXT_AREA_BOOTSTRAP_PAGE_SIZE,
  normalizeSearchValue,
  SEARCH_INPUT_BOOTSTRAP_PAGE_SIZE,
} from '../config/pickup-points-area'
import { loadBackgroundPickupPointMarkers } from '../handlers/load-background-pickup-point-markers'
import { loadInitialPickupPointMarkers } from '../handlers/load-initial-pickup-point-markers'
import { mergePickupPointMarkersCollections } from '../handlers/pickup-point-markers-collection'
import {
  createPickupPointMarkersStore,
  createPickupPointMarkersViewportCollection,
  upsertPickupPointMarkersCollection,
} from '../handlers/pickup-point-markers-store'
import type { PickupPointDetailCardData } from '../interfaces/pickup-point-card'
import type { PickupPointsMapProps } from '../interfaces/pickup-points-map'
import type { PickupPointsPageLoadState, PickupPointsRequestStatus } from '../interfaces/pickup-points-page'
import type { PickupPointBoundingBox, PickupPointLocation } from '../interfaces/pickup-points-request'
import type { PickupPointMarkersCollection } from '../interfaces/pickup-points-response'

export const usePickupPointsPage = (): PickupPointsMapProps => {
  const isMountedRef = useRef(true)
  const isInputSearchReloadRef = useRef(false)
  const searchValueRef = useRef('')
  const submittedSearchValueRef = useRef('')
  const hasCompletedFirstAreaLoadRef = useRef(false)
  const bootstrapPageSizeRef = useRef(INITIAL_AREA_BOOTSTRAP_PAGE_SIZE)
  const areaCollectionsCacheRef = useRef(new Map<string, PickupPointMarkersCollection>())
  const pickupPointMarkersStoreRef = useRef(createPickupPointMarkersStore())
  const lastFocusedSearchValueRef = useRef('')
  const loadCycleRef = useRef(0)
  const [lastMapMoveTick, setLastMapMoveTick] = useState(0)
  const [pickupPointMarkersStoreVersion, setPickupPointMarkersStoreVersion] = useState(0)
  const [searchValue, setSearchValue] = useState('')
  const [activeSearchValue, setActiveSearchValue] = useState('')
  const [isSearchLoading, setIsSearchLoading] = useState(false)
  const [searchFocusRequestId, setSearchFocusRequestId] = useState(0)
  const [nearbyExpansionStep, setNearbyExpansionStep] = useState(0)
  const [activeBoundingBox, setActiveBoundingBox] = useState<PickupPointBoundingBox>(BUDAPEST_BOUNDING_BOX)
  const [currentViewportBoundingBox, setCurrentViewportBoundingBox] = useState<PickupPointBoundingBox | null>(null)
  const [selectedPickupPoint, setSelectedPickupPoint] = useState<PickupPointDetailCardData | null>(null)
  const [loadState, setLoadState] = useState<PickupPointsPageLoadState>({
    cachedCollection: null,
    bootstrapCollection: null,
    backgroundCollection: null,
    nearbyCollection: null,
    errorMessage: null,
    isInitialLoading: true,
    isBackgroundPending: false,
    isBackgroundLoading: false,
    isNearbyLoading: false,
  })

  useEffect(() => {
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    searchValueRef.current = searchValue
  }, [searchValue])

  const cachePickupPointMarkers = (collection: PickupPointMarkersCollection | null) => {
    if (!collection) {
      return
    }

    upsertPickupPointMarkersCollection(pickupPointMarkersStoreRef.current, collection)
    setPickupPointMarkersStoreVersion((currentValue) => currentValue + 1)
  }

  useEffect(() => {
    const loadCycle = loadCycleRef.current + 1
    const bootstrapPageSize = activeSearchValue
      ? SEARCH_INPUT_BOOTSTRAP_PAGE_SIZE
      : hasCompletedFirstAreaLoadRef.current
        ? NEXT_AREA_BOOTSTRAP_PAGE_SIZE
        : INITIAL_AREA_BOOTSTRAP_PAGE_SIZE
    const areaKey = createAreaCacheKey(activeBoundingBox, activeSearchValue)

    loadCycleRef.current = loadCycle

    void loadInitialPickupPointMarkers({
      first: bootstrapPageSize,
      filters: createAreaFilters(activeBoundingBox, activeSearchValue),
    })
      .then((collection) => {
        if (!isMountedRef.current || loadCycleRef.current !== loadCycle) {
          return
        }

        if (isInputSearchReloadRef.current) {
          isInputSearchReloadRef.current = false
          setIsSearchLoading(false)

          if (searchValueRef.current === submittedSearchValueRef.current) {
            setSearchValue('')
          }

          submittedSearchValueRef.current = ''
        }

        hasCompletedFirstAreaLoadRef.current = true
        bootstrapPageSizeRef.current = bootstrapPageSize
        const cachedCollection = updateAreaCache(areaCollectionsCacheRef.current, areaKey, collection)

        cachePickupPointMarkers(collection)

        if (activeSearchValue && lastFocusedSearchValueRef.current !== activeSearchValue) {
          lastFocusedSearchValueRef.current = activeSearchValue
          setSearchFocusRequestId((currentValue) => currentValue + 1)
        }

        setLoadState({
          cachedCollection,
          bootstrapCollection: collection,
          backgroundCollection: null,
          nearbyCollection: null,
          errorMessage: null,
          isInitialLoading: false,
          isBackgroundPending: true,
          isBackgroundLoading: false,
          isNearbyLoading: false,
        })
      })
      .catch((error) => {
        if (!isMountedRef.current || loadCycleRef.current !== loadCycle) {
          return
        }

        if (isInputSearchReloadRef.current) {
          isInputSearchReloadRef.current = false
          setIsSearchLoading(false)
          submittedSearchValueRef.current = ''
        }

        setLoadState((currentState) => ({
          ...currentState,
          bootstrapCollection: null,
          backgroundCollection: null,
          nearbyCollection: null,
          errorMessage:
            error instanceof Error ? error.message : 'Failed to load pickup points for the current area.',
          isInitialLoading: false,
          isBackgroundPending: false,
          isBackgroundLoading: false,
          isNearbyLoading: false,
        }))
      })
  }, [activeBoundingBox, activeSearchValue])

  useEffect(() => {
    const bootstrapCollection = loadState.bootstrapCollection

    if (
      loadState.isInitialLoading ||
      loadState.isBackgroundLoading ||
      loadState.isNearbyLoading ||
      loadState.errorMessage ||
      !loadState.isBackgroundPending ||
      !bootstrapCollection
    ) {
      return
    }

    const scheduledLoadCycle = loadCycleRef.current
    const areaKey = createAreaCacheKey(activeBoundingBox, activeSearchValue)
    const timeoutId = window.setTimeout(() => {
      if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
        return
      }

      setLoadState((currentState) => ({
        ...currentState,
        isBackgroundPending: false,
        isBackgroundLoading: true,
      }))

      void loadBackgroundPickupPointMarkers(
        {
          first: BACKGROUND_MARKER_PAGE_SIZE,
          bootstrapPageSize: bootstrapPageSizeRef.current,
          bootstrapPagesCount: AREA_BOOTSTRAP_PAGES,
          filters: createAreaFilters(activeBoundingBox, activeSearchValue),
          totalCount: bootstrapCollection.totalCount,
        },
        {
          onProgress: (backgroundCollection) => {
            if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
              return
            }

            const cachedCollection = updateAreaCache(
              areaCollectionsCacheRef.current,
              areaKey,
              backgroundCollection,
            )

            cachePickupPointMarkers(backgroundCollection)

            setLoadState((currentState) => ({
              ...currentState,
              cachedCollection,
              backgroundCollection,
            }))
          },
        },
      )
        .then((backgroundCollection) => {
          if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
            return
          }

          const cachedCollection = updateAreaCache(
            areaCollectionsCacheRef.current,
            areaKey,
            backgroundCollection,
          )

          cachePickupPointMarkers(backgroundCollection)

          setLoadState((currentState) => ({
            ...currentState,
            cachedCollection,
            backgroundCollection: backgroundCollection ?? currentState.backgroundCollection,
            isBackgroundLoading: false,
          }))
        })
        .catch((error) => {
          if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
            return
          }

          setLoadState((currentState) => ({
            ...currentState,
            errorMessage:
              error instanceof Error ? error.message : 'Failed to load more pickup points for the current area.',
            isBackgroundLoading: false,
          }))
        })
    }, IDLE_BACKGROUND_FETCH_DELAY_MS)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [
    activeBoundingBox,
    activeSearchValue,
    lastMapMoveTick,
    loadState.bootstrapCollection,
    loadState.errorMessage,
    loadState.isBackgroundLoading,
    loadState.isBackgroundPending,
    loadState.isInitialLoading,
    loadState.isNearbyLoading,
  ])

  const onAreaCenterChange = (center: PickupPointLocation) => {
    setLastMapMoveTick(Date.now())

    if (activeSearchValue) {
      lastFocusedSearchValueRef.current = ''
      setSearchValue('')
      setNearbyExpansionStep(0)
      setLoadState((currentState) => ({
        ...currentState,
        nearbyCollection: null,
        errorMessage: null,
        isInitialLoading: true,
        isBackgroundPending: false,
        isBackgroundLoading: false,
        isNearbyLoading: false,
      }))
      setActiveSearchValue('')
      setActiveBoundingBox(createBoundingBoxAroundLocation(center))
      return
    }

    if (isLocationInsideBoundingBox(center, activeBoundingBox)) {
      return
    }

    setNearbyExpansionStep(0)
    setLoadState((currentState) => ({
      ...currentState,
      nearbyCollection: null,
      errorMessage: null,
      isInitialLoading: true,
      isBackgroundPending: false,
      isBackgroundLoading: false,
      isNearbyLoading: false,
    }))
    setActiveBoundingBox(createBoundingBoxAroundLocation(center))
  }

  const onViewportChange = (boundingBox: PickupPointBoundingBox) => {
    setCurrentViewportBoundingBox(boundingBox)
  }

  useEffect(() => {
    if (
      loadState.isInitialLoading ||
      loadState.isBackgroundPending ||
      loadState.isBackgroundLoading ||
      loadState.isNearbyLoading ||
      loadState.errorMessage ||
      Boolean(activeSearchValue) ||
      nearbyExpansionStep >= MAX_NEARBY_EXPANSION_STEPS
    ) {
      return
    }

    const scheduledLoadCycle = loadCycleRef.current
    const nextExpansionStep = nearbyExpansionStep + 1
    const timeoutId = window.setTimeout(() => {
      if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
        return
      }

      const nearbyBoundingBox = expandBoundingBox(activeBoundingBox, nextExpansionStep)
      const nearbyAreaKey = createAreaCacheKey(nearbyBoundingBox, activeSearchValue)
      let nearbyExpansionCollection: PickupPointMarkersCollection | null = null

      setLoadState((currentState) => ({
        ...currentState,
        isNearbyLoading: true,
      }))

      void loadInitialPickupPointMarkers({
        first: NEXT_AREA_BOOTSTRAP_PAGE_SIZE,
        filters: createAreaFilters(nearbyBoundingBox, activeSearchValue),
      })
        .then((initialCollection) => {
          if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
            return null
          }

          nearbyExpansionCollection = initialCollection
          const cachedCollection = updateAreaCache(
            areaCollectionsCacheRef.current,
            nearbyAreaKey,
            initialCollection,
          )

          cachePickupPointMarkers(initialCollection)

          setLoadState((currentState) => ({
            ...currentState,
            cachedCollection,
            nearbyCollection: mergePickupPointMarkersCollections(
              currentState.nearbyCollection,
              nearbyExpansionCollection,
            ),
          }))

          return loadBackgroundPickupPointMarkers(
            {
              first: BACKGROUND_MARKER_PAGE_SIZE,
              bootstrapPageSize: NEXT_AREA_BOOTSTRAP_PAGE_SIZE,
              bootstrapPagesCount: AREA_BOOTSTRAP_PAGES,
              filters: createAreaFilters(nearbyBoundingBox, activeSearchValue),
              totalCount: initialCollection.totalCount,
            },
            {
              onProgress: (backgroundCollection) => {
                if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
                  return
                }

                nearbyExpansionCollection = mergePickupPointMarkersCollections(
                  initialCollection,
                  backgroundCollection,
                )
                const cachedCollection = updateAreaCache(
                  areaCollectionsCacheRef.current,
                  nearbyAreaKey,
                  nearbyExpansionCollection,
                )

                cachePickupPointMarkers(nearbyExpansionCollection)

                setLoadState((currentState) => ({
                  ...currentState,
                  cachedCollection,
                  nearbyCollection: mergePickupPointMarkersCollections(
                    currentState.nearbyCollection,
                    nearbyExpansionCollection,
                  ),
                }))
              },
            },
          )
        })
        .then((backgroundCollection) => {
          if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
            return
          }

          const finalNearbyExpansionCollection = mergePickupPointMarkersCollections(
            nearbyExpansionCollection,
            backgroundCollection,
          )
          const cachedCollection = updateAreaCache(
            areaCollectionsCacheRef.current,
            nearbyAreaKey,
            finalNearbyExpansionCollection,
          )

          cachePickupPointMarkers(finalNearbyExpansionCollection)

          setLoadState((currentState) => ({
            ...currentState,
            cachedCollection,
            nearbyCollection: mergePickupPointMarkersCollections(
              currentState.nearbyCollection,
              finalNearbyExpansionCollection,
            ),
            isNearbyLoading: false,
          }))
          setNearbyExpansionStep(nextExpansionStep)
        })
        .catch((error) => {
          if (!isMountedRef.current || loadCycleRef.current !== scheduledLoadCycle) {
            return
          }

          setLoadState((currentState) => ({
            ...currentState,
            errorMessage:
              error instanceof Error ? error.message : 'Failed to load nearby pickup points.',
            isNearbyLoading: false,
          }))
        })
    }, IDLE_NEARBY_FETCH_DELAY_MS)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [
    activeBoundingBox,
    activeSearchValue,
    lastMapMoveTick,
    loadState.errorMessage,
    loadState.isBackgroundLoading,
    loadState.isBackgroundPending,
    loadState.isInitialLoading,
    loadState.isNearbyLoading,
    nearbyExpansionStep,
  ])

  const onSearchSubmit = () => {
    const nextSearchValue = normalizeSearchValue(searchValue)

    if (nextSearchValue === activeSearchValue) {
      return
    }

    isInputSearchReloadRef.current = true
    submittedSearchValueRef.current = nextSearchValue
    setIsSearchLoading(true)
    startAreaReload({
      searchTerm: nextSearchValue,
      setNearbyExpansionStep,
      setLoadState,
      setActiveSearchValue,
    })
  }

  const onSearchClear = () => {
    if (!searchValue && !activeSearchValue) {
      return
    }

    setSearchValue('')
    lastFocusedSearchValueRef.current = ''
    submittedSearchValueRef.current = ''

    if (!activeSearchValue) {
      return
    }

    isInputSearchReloadRef.current = true
    setIsSearchLoading(true)
    startAreaReload({
      searchTerm: '',
      setNearbyExpansionStep,
      setLoadState,
      setActiveSearchValue,
    })
  }

  const loadedPickupPointsCollection = useMemo(() => {
    return mergePickupPointMarkersCollections(
      loadState.cachedCollection,
      loadState.bootstrapCollection,
      loadState.backgroundCollection,
      loadState.nearbyCollection,
    )
  }, [
    loadState.backgroundCollection,
    loadState.bootstrapCollection,
    loadState.cachedCollection,
    loadState.nearbyCollection,
  ])

  const pickupPointsCollection = useMemo(() => {
    if (activeSearchValue || !currentViewportBoundingBox) {
      return loadedPickupPointsCollection
    }

    return createPickupPointMarkersViewportCollection(
      pickupPointMarkersStoreRef.current,
      currentViewportBoundingBox,
    )
  }, [
    activeSearchValue,
    currentViewportBoundingBox,
    loadedPickupPointsCollection,
    pickupPointMarkersStoreVersion,
  ])

  const requestStatus = useMemo<PickupPointsRequestStatus>(() => {
    return getPickupPointsRequestStatus(
      loadState,
      loadedPickupPointsCollection,
      activeSearchValue,
      bootstrapPageSizeRef.current,
    )
  }, [activeSearchValue, loadState, loadedPickupPointsCollection])

  const selectedPickupPointText = useMemo(() => {
    return getSelectedPickupPointText(selectedPickupPoint)
  }, [selectedPickupPoint])

  const isBlockingLoading = !hasCompletedFirstAreaLoadRef.current && loadState.isInitialLoading

  return {
    isBlockingLoading,
    isSearchLoading,
    onAreaCenterChange,
    onViewportChange,
    onPickupPointSelect: setSelectedPickupPoint,
    onSearchChange: setSearchValue,
    onSearchClear,
    onSearchSubmit,
    pickupPointsCollection,
    requestBadgeColor: requestStatus.badgeColor,
    requestBadgeLabel: requestStatus.badgeLabel,
    requestHelperText: requestStatus.helperText,
    selectedPickupPointText,
    searchFocusRequestId,
    searchValue,
  }
}
