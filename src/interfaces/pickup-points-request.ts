import type { PickupPointMarkerLocation } from './pickup-points-response'

export type PickupPointLocation = PickupPointMarkerLocation

export interface PickupPointBoundingBox {
  southWest: PickupPointLocation
  northEast: PickupPointLocation
}

export interface PickupPointFilterInput {
  country?: string
  search?: string
  boundingBox?: PickupPointBoundingBox
}

export interface PickupPointsRequest {
  sessionId?: string
  first?: number
  page?: number
  filters?: PickupPointFilterInput
}

export type PickupPointMarkersRequest = PickupPointsRequest

export interface PickupPointDetailRequest {
  sessionId?: string
  pickupPointId: string
}

export interface PickupPointsQueryVariables {
  sessionId: string
  first: number
  page: number
  filters?: PickupPointFilterInput
}

export interface PickupPointDetailQueryVariables {
  sessionId: string
  pickupPointId: string
}
