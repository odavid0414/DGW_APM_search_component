import type { Map, MapGeoJSONFeature } from 'maplibre-gl'
import type {
  PickupPointCardPosition,
  PickupPointDetailCardData,
} from '../interfaces/pickup-point-card'
import type { PickupPointDetail, PickupPointMarkersCollection } from '../interfaces/pickup-points-response'

const CARD_EDGE_PADDING = 16
const CARD_POINT_GAP = 18

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

export const getPickupPointPreviewFromFeature = (
  feature: MapGeoJSONFeature,
  pickupPointsCollection: PickupPointMarkersCollection | null,
): PickupPointDetailCardData | null => {
  if (feature.geometry.type !== 'Point') {
    return null
  }

  const pickupPointId = feature.properties?.id

  if (typeof pickupPointId !== 'string') {
    return null
  }

  const pickupPoint = pickupPointsCollection?.data.find((entry) => entry.id === pickupPointId)

  if (pickupPoint) {
    return {
      id: pickupPoint.id,
      latitude: pickupPoint.location.latitude,
      longitude: pickupPoint.location.longitude,
    }
  }

  const [longitude, latitude] = feature.geometry.coordinates

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return null
  }

  return {
    id: pickupPointId,
    latitude,
    longitude,
  }
}

export const createPickupPointDetailCardData = (
  pickupPointPreview: PickupPointDetailCardData,
  pickupPointDetail?: PickupPointDetail | null,
  state: Pick<PickupPointDetailCardData, 'errorMessage' | 'isLoading'> = {},
): PickupPointDetailCardData => {
  return {
    id: pickupPointPreview.id,
    latitude: pickupPointPreview.latitude,
    longitude: pickupPointPreview.longitude,
    name: pickupPointDetail?.name ?? null,
    address: pickupPointDetail?.address ?? null,
    openingHours: pickupPointDetail?.openingHours ?? [],
    isLoading: state.isLoading ?? false,
    errorMessage: state.errorMessage ?? null,
  }
}

export const getPickupPointCardPosition = (
  map: Map,
  cardElement: HTMLElement,
  pickupPoint: PickupPointDetailCardData,
): PickupPointCardPosition => {
  const projectedPoint = map.project([pickupPoint.longitude, pickupPoint.latitude])
  const mapContainer = map.getContainer()
  const mapWidth = mapContainer.clientWidth
  const mapHeight = mapContainer.clientHeight
  const cardWidth = cardElement.offsetWidth
  const cardHeight = cardElement.offsetHeight
  const canPlaceRight = projectedPoint.x + CARD_POINT_GAP + cardWidth + CARD_EDGE_PADDING <= mapWidth
  const canPlaceLeft = projectedPoint.x - CARD_POINT_GAP - cardWidth - CARD_EDGE_PADDING >= 0
  const side = canPlaceRight || !canPlaceLeft ? 'right' : 'left'
  const preferredLeft =
    side === 'right'
      ? projectedPoint.x + CARD_POINT_GAP
      : projectedPoint.x - cardWidth - CARD_POINT_GAP
  const maxLeft = Math.max(CARD_EDGE_PADDING, mapWidth - cardWidth - CARD_EDGE_PADDING)
  const maxTop = Math.max(CARD_EDGE_PADDING, mapHeight - cardHeight - CARD_EDGE_PADDING)

  return {
    left: clamp(preferredLeft, CARD_EDGE_PADDING, maxLeft),
    top: clamp(projectedPoint.y - cardHeight / 2, CARD_EDGE_PADDING, maxTop),
    side,
    anchorY: clamp(projectedPoint.y, CARD_EDGE_PADDING, mapHeight - CARD_EDGE_PADDING),
  }
}

export const applyPickupPointCardPosition = (
  cardElement: HTMLElement,
  cardPosition: PickupPointCardPosition,
) => {
  cardElement.style.left = `${cardPosition.left}px`
  cardElement.style.top = `${cardPosition.top}px`
  cardElement.style.setProperty(
    '--pickup-point-card-anchor-y',
    `${cardPosition.anchorY - cardPosition.top}px`,
  )
  cardElement.dataset.side = cardPosition.side
}
