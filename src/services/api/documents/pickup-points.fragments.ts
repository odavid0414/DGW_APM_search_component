import { gql } from 'graphql-request'

export const PICKUP_POINT_MARKER_LOCATION_FIELDS = gql`
  location {
    latitude
    longitude
  }
`

export const PICKUP_POINT_MARKER_FIELDS = gql`
  id
  ${PICKUP_POINT_MARKER_LOCATION_FIELDS}
`

export const PICKUP_POINT_OPENING_HOUR_TIME_FIELDS = gql`
  hour
  minute
`

export const PICKUP_POINT_DETAIL_FIELDS = gql`
  name
  openingHours {
    day
    start {
      ${PICKUP_POINT_OPENING_HOUR_TIME_FIELDS}
    }
    end {
      ${PICKUP_POINT_OPENING_HOUR_TIME_FIELDS}
    }
  }
  address {
    country
    city
    postalCode
    addressLine1
  }
`

export const PICKUP_POINTS_PAGINATOR_FIELDS = gql`
  paginatorInfo {
    count
    currentPage
    firstItem
    hasMorePages
    lastItem
    lastPage
    perPage
    total
  }
`
