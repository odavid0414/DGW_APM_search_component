import type { PickupPointDetailCardData } from './pickup-point-card'
import type { PickupPointBoundingBox, PickupPointLocation } from './pickup-points-request'
import type { PickupPointMarkersCollection } from './pickup-points-response'

export interface PickupPointsMapProps {
  isBlockingLoading: boolean
  isSearchLoading: boolean
  onAreaCenterChange?: (center: PickupPointLocation) => void
  onViewportChange?: (boundingBox: PickupPointBoundingBox) => void
  onPickupPointSelect?: (pickupPoint: PickupPointDetailCardData) => void
  onSearchChange: (value: string) => void
  onSearchClear: () => void
  onSearchSubmit: () => void
  requestBadgeColor: string
  requestBadgeLabel: string
  requestHelperText: string
  pickupPointsCollection: PickupPointMarkersCollection | null
  selectedPickupPointText?: string | null
  searchFocusRequestId: number
  searchValue: string
}
