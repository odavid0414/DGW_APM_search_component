import type { PickupPointMarkersCollection } from './pickup-points-response'
import type { PickupPointDetailCardData } from './pickup-point-card'

export interface PickupPointsPageLoadState {
  cachedCollection: PickupPointMarkersCollection | null
  bootstrapCollection: PickupPointMarkersCollection | null
  backgroundCollection: PickupPointMarkersCollection | null
  nearbyCollection: PickupPointMarkersCollection | null
  errorMessage: string | null
  isInitialLoading: boolean
  isBackgroundPending: boolean
  isBackgroundLoading: boolean
  isNearbyLoading: boolean
}

export interface PickupPointsRequestStatus {
  badgeColor: string
  badgeLabel: string
  helperText: string
}

export interface PickupPointsSelectedPickupPointSummary {
  pickupPoint: PickupPointDetailCardData | null
  text: string | null
}
