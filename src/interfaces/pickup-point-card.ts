import type {
  PickupPointDetailAddress,
  PickupPointDetailOpeningHour,
} from './pickup-points-response'

export interface PickupPointDetailCardData {
  id: string
  latitude: number
  longitude: number
  name?: string | null
  address?: PickupPointDetailAddress | null
  openingHours?: PickupPointDetailOpeningHour[]
  isLoading?: boolean
  errorMessage?: string | null
}

export interface PickupPointDetailCardProps {
  pickupPoint: PickupPointDetailCardData
  onClose: () => void
  onSelect?: () => void
}

export interface PickupPointCardPosition {
  left: number
  top: number
  side: 'left' | 'right'
  anchorY: number
}
