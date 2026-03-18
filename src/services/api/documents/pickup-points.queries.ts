import { gql } from 'graphql-request'
import {
  PICKUP_POINT_DETAIL_FIELDS,
  PICKUP_POINT_MARKER_FIELDS,
  PICKUP_POINTS_PAGINATOR_FIELDS,
} from './pickup-points.fragments'

export const PICKUP_POINT_MARKERS_QUERY = gql`
  query PickupPointMarkers(
    $sessionId: ID!
    $first: Int!
    $page: Int!
    $filters: PickupPointFilterInput
  ) {
    session(id: $sessionId) {
      pickupPoint {
        pickupPoints(filters: $filters) {
          points(first: $first, page: $page) {
            data {
              ${PICKUP_POINT_MARKER_FIELDS}
            }
            ${PICKUP_POINTS_PAGINATOR_FIELDS}
          }
        }
      }
    }
  }
`

export const PICKUP_POINT_DETAIL_QUERY = gql`
  query PickupPointDetail($sessionId: ID!, $pickupPointId: ID!) {
    session(id: $sessionId) {
      pickupPoint {
        pickupPoint(id: $pickupPointId) {
          ${PICKUP_POINT_DETAIL_FIELDS}
        }
      }
    }
  }
`
