import type { PickupPointsRequest } from '../interfaces/pickup-points-request'
import type { PickupPointMarkersCollection } from '../interfaces/pickup-points-response'
import type { GraphqlRequestOptions } from '../services/api/graphql-api-client'
import { getPickupPointMarkersPage } from '../services/api/pickup-points'
import { createPickupPointMarkersCollection } from './pickup-point-markers-collection'

const INITIAL_MARKER_PAGE_SIZE = 500
const INITIAL_MARKER_PAGES = [1, 2] as const

export const loadInitialPickupPointMarkers = async (
  request: PickupPointsRequest = {},
  requestOptions: GraphqlRequestOptions = {},
): Promise<PickupPointMarkersCollection> => {
  const first = request.first ?? INITIAL_MARKER_PAGE_SIZE
  const pickupPointPages = await Promise.all(
    INITIAL_MARKER_PAGES.map((page) =>
      getPickupPointMarkersPage(
        {
          ...request,
          first,
          page,
        },
        requestOptions,
      ),
    ),
  )

  return createPickupPointMarkersCollection(pickupPointPages)
}
