export interface PickupPointMarkerLocation {
  latitude: number
  longitude: number
}

export interface PickupPointMarker {
  id: string
  location: PickupPointMarkerLocation
}

export interface PickupPointAddress {
  country: string
  state: string | null
  city: string
  postalCode: string
  addressLine1: string
  addressLine2: string | null
  note: string | null
}

export interface PickupPointOpeningHour {
  day: string
}

export interface PickupPointOpeningHourTime {
  hour: number
  minute: number
}

export interface PickupPointDetailOpeningHour {
  day: string
  start: PickupPointOpeningHourTime | null
  end: PickupPointOpeningHourTime | null
}

export interface PickupPointDetailAddress {
  country: string
  city: string
  postalCode: string
  addressLine1: string
}

export interface PickupPointDetail {
  name: string
  openingHours: PickupPointDetailOpeningHour[]
  address: PickupPointDetailAddress
}

export interface PickupPoint {
  id: string
  name: string
  type: string
  isOpen: boolean
  isAvailable: boolean
  location: PickupPointMarkerLocation
  address: PickupPointAddress
  openingHours: PickupPointOpeningHour[]
}

export interface PickupPointsPaginatorInfo {
  count: number
  currentPage: number
  firstItem: number | null
  hasMorePages: boolean
  lastItem: number | null
  lastPage: number
  perPage: number
  total: number
}

export interface PickupPointsPage<TItem> {
  data: TItem[]
  paginatorInfo: PickupPointsPaginatorInfo
}

export type PickupPointsMarkersPage = PickupPointsPage<PickupPointMarker>

export type PickupPointsFullPage = PickupPointsPage<PickupPoint>

export interface PickupPointMarkersCollection {
  data: PickupPointMarker[]
  loadedCount: number
  totalCount: number
  loadedPages: number[]
  lastPage: number
  perPage: number
}

export interface GraphqlQueryResponse<TData> {
  data: TData
}

export interface PickupPointMarkersQueryData {
  session: {
    pickupPoint: {
      pickupPoints: {
        points: PickupPointsMarkersPage
      }
    }
  }
}

export interface PickupPointsQueryData {
  session: {
    pickupPoint: {
      pickupPoints: {
        points: PickupPointsFullPage
      }
    }
  }
}

export interface PickupPointDetailQueryData {
  session: {
    pickupPoint: {
      pickupPoint: PickupPointDetail | null
    }
  }
}

export type PickupPointMarkersQueryResponse = GraphqlQueryResponse<PickupPointMarkersQueryData>

export type PickupPointsQueryResponse = GraphqlQueryResponse<PickupPointsQueryData>

export type PickupPointDetailQueryResponse = GraphqlQueryResponse<PickupPointDetailQueryData>
