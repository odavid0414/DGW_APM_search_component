import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Badge, Box, Card, Group, LoadingOverlay, Stack, Text, Title } from '@mantine/core'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { PickupPointDetailCardData } from '../interfaces/pickup-point-card'
import type { PickupPointsMapProps } from '../interfaces/pickup-points-map'
import type { PickupPointDetail, PickupPointMarkersCollection } from '../interfaces/pickup-points-response'
import { getPickupPointDetails } from '../services/api/pickup-points'
import { PickupPointDetailCard } from './PickupPointDetailCard'
import { PickupPointSearchInput } from './PickupPointSearchInput'
import {
  CLUSTER_LAYER_ID,
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  MAP_STYLE,
  UNCLUSTERED_LAYER_ID,
} from './pickup-points-map.config'
import { createFeatureCollection, fitMapToPickupPointMarkers } from './pickup-points-map.geo'
import {
  addMarkersLayers,
  bindInteractiveCursor,
  getMarkersSource,
  handleClusterClick,
} from './pickup-points-map.layers'
import {
  createPickupPointDetailCardData,
  applyPickupPointCardPosition,
  getPickupPointCardPosition,
  getPickupPointPreviewFromFeature,
} from './pickup-points-map.selection'
import { createBoundingBoxFromMap } from './pickup-points-map.viewport'
import './PickupPointsMap.css'

export const PickupPointsMap = ({
  isBlockingLoading,
  isSearchLoading,
  onAreaCenterChange,
  onViewportChange,
  onPickupPointSelect,
  onSearchChange,
  onSearchClear,
  onSearchSubmit,
  requestBadgeColor,
  requestBadgeLabel,
  requestHelperText,
  pickupPointsCollection,
  selectedPickupPointText,
  searchFocusRequestId,
  searchValue,
}: PickupPointsMapProps) => {
  const isMapLoadingOverlayVisible = isBlockingLoading || isSearchLoading
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const selectedCardRef = useRef<HTMLDivElement | null>(null)
  const pickupPointsCollectionRef = useRef<PickupPointMarkersCollection | null>(pickupPointsCollection)
  const pickupPointDetailsCacheRef = useRef(new Map<string, PickupPointDetail>())
  const onAreaCenterChangeRef = useRef(onAreaCenterChange)
  const onViewportChangeRef = useRef(onViewportChange)
  const detailRequestIdRef = useRef(0)
  const hasAppliedInitialFitRef = useRef(false)
  const shouldIgnoreNextMoveEndRef = useRef(false)
  const lastAppliedSearchFocusRequestIdRef = useRef(0)
  const [isMapReady, setIsMapReady] = useState(false)
  const [selectedPickupPoint, setSelectedPickupPoint] = useState<PickupPointDetailCardData | null>(null)

  useEffect(() => {
    pickupPointsCollectionRef.current = pickupPointsCollection
  }, [pickupPointsCollection])

  useEffect(() => {
    onAreaCenterChangeRef.current = onAreaCenterChange
  }, [onAreaCenterChange])

  useEffect(() => {
    onViewportChangeRef.current = onViewportChange
  }, [onViewportChange])

  const closeSelectedPickupPoint = () => {
    detailRequestIdRef.current += 1
    setSelectedPickupPoint(null)
  }

  const selectPickupPoint = (pickupPointPreview: PickupPointDetailCardData) => {
    const cachedPickupPointDetail = pickupPointDetailsCacheRef.current.get(pickupPointPreview.id)

    if (cachedPickupPointDetail) {
      setSelectedPickupPoint(createPickupPointDetailCardData(pickupPointPreview, cachedPickupPointDetail))
      return
    }

    const requestId = detailRequestIdRef.current + 1

    detailRequestIdRef.current = requestId
    setSelectedPickupPoint(createPickupPointDetailCardData(pickupPointPreview, null, { isLoading: true }))

    void getPickupPointDetails({
      pickupPointId: pickupPointPreview.id,
    })
      .then((pickupPointDetail) => {
        if (detailRequestIdRef.current !== requestId) {
          return
        }

        if (!pickupPointDetail) {
          setSelectedPickupPoint(
            createPickupPointDetailCardData(pickupPointPreview, null, {
              errorMessage: 'Pickup point details were not found.',
            }),
          )
          return
        }

        pickupPointDetailsCacheRef.current.set(pickupPointPreview.id, pickupPointDetail)
        setSelectedPickupPoint(createPickupPointDetailCardData(pickupPointPreview, pickupPointDetail))
      })
      .catch((error) => {
        if (detailRequestIdRef.current !== requestId) {
          return
        }

        setSelectedPickupPoint(
          createPickupPointDetailCardData(pickupPointPreview, null, {
            errorMessage:
              error instanceof Error ? error.message : 'Failed to load pickup point details.',
          }),
        )
      })
  }

  useEffect(() => {
    const mapContainer = mapContainerRef.current

    if (!mapContainer || mapRef.current) {
      return
    }

    const map = new maplibregl.Map({
      container: mapContainer,
      style: MAP_STYLE,
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
    })
    const cursorCleanups: Array<() => void> = []
    const handleLayerClusterClick = (event: maplibregl.MapLayerMouseEvent) => {
      void handleClusterClick(map, event)
    }
    const handleMoveEnd = () => {
      onViewportChangeRef.current?.(createBoundingBoxFromMap(map))

      if (shouldIgnoreNextMoveEndRef.current) {
        shouldIgnoreNextMoveEndRef.current = false
        return
      }

      const center = map.getCenter()

      onAreaCenterChangeRef.current?.({
        latitude: center.lat,
        longitude: center.lng,
      })
    }
    const handleUnclusteredClick = (event: maplibregl.MapLayerMouseEvent) => {
      const feature = event.features?.[0]

      if (!feature) {
        return
      }

      const pickupPointPreview = getPickupPointPreviewFromFeature(feature, pickupPointsCollectionRef.current)

      if (!pickupPointPreview) {
        return
      }

      selectPickupPoint(pickupPointPreview)
    }
    const handleMapClick = (event: maplibregl.MapMouseEvent) => {
      const interactiveFeatures = map.queryRenderedFeatures(event.point, {
        layers: [CLUSTER_LAYER_ID, UNCLUSTERED_LAYER_ID],
      })

      if (interactiveFeatures.length === 0) {
        closeSelectedPickupPoint()
      }
    }

    const handleMapLoad = () => {
      addMarkersLayers(map)
      cursorCleanups.push(bindInteractiveCursor(map, CLUSTER_LAYER_ID))
      cursorCleanups.push(bindInteractiveCursor(map, UNCLUSTERED_LAYER_ID))
      map.on('click', CLUSTER_LAYER_ID, handleLayerClusterClick)
      map.on('click', UNCLUSTERED_LAYER_ID, handleUnclusteredClick)
      map.on('click', handleMapClick)
      map.resize()
      setIsMapReady(true)
    }

    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.on('load', handleMapLoad)
    map.on('moveend', handleMoveEnd)
    window.requestAnimationFrame(() => {
      map.resize()
    })
    mapRef.current = map

    const resizeObserver = new ResizeObserver(() => {
      map.resize()
    })

    resizeObserver.observe(mapContainer)

    return () => {
      resizeObserver.disconnect()
      cursorCleanups.forEach((cleanup) => {
        cleanup()
      })
      map.off('load', handleMapLoad)
      map.off('moveend', handleMoveEnd)
      map.off('click', CLUSTER_LAYER_ID, handleLayerClusterClick)
      map.off('click', UNCLUSTERED_LAYER_ID, handleUnclusteredClick)
      map.off('click', handleMapClick)
      map.remove()
      mapRef.current = null
      setIsMapReady(false)
      closeSelectedPickupPoint()
      hasAppliedInitialFitRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!isMapReady || !mapRef.current) {
      return
    }

    const source = getMarkersSource(mapRef.current)

    if (!source) {
      return
    }

    source.setData(createFeatureCollection(pickupPointsCollection?.data ?? []))

    if (
      pickupPointsCollection &&
      pickupPointsCollection.data.length > 0 &&
      !hasAppliedInitialFitRef.current
    ) {
      hasAppliedInitialFitRef.current = true
      fitMapToPickupPointMarkers(mapRef.current, pickupPointsCollection.data)
    }
  }, [isMapReady, pickupPointsCollection])

  useEffect(() => {
    if (
      !isMapReady ||
      !mapRef.current ||
      !pickupPointsCollection ||
      pickupPointsCollection.data.length === 0 ||
      searchFocusRequestId === 0 ||
      lastAppliedSearchFocusRequestIdRef.current === searchFocusRequestId
    ) {
      return
    }

    lastAppliedSearchFocusRequestIdRef.current = searchFocusRequestId
    shouldIgnoreNextMoveEndRef.current = true
    fitMapToPickupPointMarkers(mapRef.current, pickupPointsCollection.data)
  }, [isMapReady, pickupPointsCollection, searchFocusRequestId])

  useLayoutEffect(() => {
    if (!selectedPickupPoint || !selectedCardRef.current || !mapRef.current) {
      return
    }

    const cardPosition = getPickupPointCardPosition(
      mapRef.current,
      selectedCardRef.current,
      selectedPickupPoint,
    )

    applyPickupPointCardPosition(selectedCardRef.current, cardPosition)
  }, [selectedPickupPoint])

  useEffect(() => {
    if (!selectedPickupPoint || !selectedCardRef.current || !mapRef.current) {
      return
    }

    const map = mapRef.current
    const syncCardPosition = () => {
      if (!selectedCardRef.current) {
        return
      }

      const cardPosition = getPickupPointCardPosition(map, selectedCardRef.current, selectedPickupPoint)

      applyPickupPointCardPosition(selectedCardRef.current, cardPosition)
    }

    syncCardPosition()
    map.on('move', syncCardPosition)
    map.on('resize', syncCardPosition)

    return () => {
      map.off('move', syncCardPosition)
      map.off('resize', syncCardPosition)
    }
  }, [selectedPickupPoint])

  return (
    <Box className="pickup-points-map-page">
      <Card className="pickup-points-map-shell" radius="xl" p="xl" shadow="sm" withBorder>
        <Stack className="pickup-points-map-content" gap="lg">
          <Group justify="space-between" align="flex-start" gap="md">
            <div>
              <Title order={1}>Pickup points</Title>
              <Text c="dimmed" mt={8}>
                Minimal MapLibre shell with OpenStreetMap tiles and Mantine search.
              </Text>
              <Text c="dimmed" mt={6} size="sm">
                {requestHelperText}
              </Text>
              {selectedPickupPointText ? (
                <Text c="teal.8" mt={6} size="sm">
                  {selectedPickupPointText}
                </Text>
              ) : null}
            </div>

            <Badge color={requestBadgeColor} variant="light">
              {requestBadgeLabel}
            </Badge>
          </Group>

          <Group align="flex-end" justify="space-between" gap="md" wrap="wrap">
            <PickupPointSearchInput
              value={searchValue}
              onChange={onSearchChange}
              onClear={onSearchClear}
              onSubmit={onSearchSubmit}
            />

            <Text c="dimmed" size="sm">
              {pickupPointsCollection
                ? `${pickupPointsCollection.loadedCount} marker coordinates are currently drawn on the map.`
                : 'Search suggestions will be wired in the next step.'}
            </Text>
          </Group>

          <Box className="pickup-points-map-frame">
            <LoadingOverlay
              visible={isMapLoadingOverlayVisible}
              zIndex={4}
              loaderProps={{
                color: 'teal',
                size: 'lg',
                type: 'bars',
              }}
              overlayProps={{
                backgroundOpacity: 0.45,
                blur: 3,
                radius: 'lg',
              }}
            />
            <Box ref={mapContainerRef} className="pickup-points-map-canvas" />

            {selectedPickupPoint ? (
              <Box ref={selectedCardRef} className="pickup-points-map-card">
                <Box className="pickup-points-map-card__arrow" />
                <PickupPointDetailCard
                  pickupPoint={selectedPickupPoint}
                  onClose={closeSelectedPickupPoint}
                  onSelect={() => {
                    onPickupPointSelect?.(selectedPickupPoint)
                  }}
                />
              </Box>
            ) : null}
          </Box>
        </Stack>
      </Card>
    </Box>
  )
}
