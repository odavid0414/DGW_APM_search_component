import { env } from '../../config/env'
import type {
  PickupPointDetailQueryVariables,
  PickupPointDetailRequest,
  PickupPointMarkersRequest,
  PickupPointsQueryVariables,
} from '../../interfaces/pickup-points-request'
import type {
  PickupPointDetail,
  PickupPointDetailQueryData,
  PickupPointMarkersQueryData,
  PickupPointsMarkersPage,
} from '../../interfaces/pickup-points-response'
import {
  PICKUP_POINT_DETAIL_QUERY,
  PICKUP_POINT_MARKERS_QUERY,
} from './documents/pickup-points.queries'
import { graphqlRequest, type GraphqlRequestOptions } from './graphql-api-client'

const DEFAULT_MARKER_PAGE_SIZE = 500
const DEFAULT_PAGE = 1

const normalizePickupPointMarkersRequest = (
  request: PickupPointMarkersRequest = {},
): PickupPointsQueryVariables => {
  return {
    sessionId: request.sessionId?.trim() || env.sessionId,
    first: request.first ?? DEFAULT_MARKER_PAGE_SIZE,
    page: request.page ?? DEFAULT_PAGE,
    filters: request.filters,
  }
}

const normalizePickupPointDetailRequest = (
  request: PickupPointDetailRequest,
): PickupPointDetailQueryVariables => {
  return {
    sessionId: request.sessionId?.trim() || env.sessionId,
    pickupPointId: request.pickupPointId,
  }
}

export const getPickupPointMarkersPage = async (
  request: PickupPointMarkersRequest = {},
  requestOptions: GraphqlRequestOptions = {},
): Promise<PickupPointsMarkersPage> => {
  const params = normalizePickupPointMarkersRequest(request)
  const response = await graphqlRequest<PickupPointMarkersQueryData>(
    PICKUP_POINT_MARKERS_QUERY,
    params,
    requestOptions,
  )

  return response.session.pickupPoint.pickupPoints.points
}

export const getPickupPointDetails = async (
  request: PickupPointDetailRequest,
  requestOptions: GraphqlRequestOptions = {},
): Promise<PickupPointDetail | null> => {
  const params = normalizePickupPointDetailRequest(request)
  const response = await graphqlRequest<PickupPointDetailQueryData>(
    PICKUP_POINT_DETAIL_QUERY,
    params,
    requestOptions,
  )

  return response.session.pickupPoint.pickupPoint
}
