import type { PickupPointDetailCardData } from '../interfaces/pickup-point-card'
import type {
  PickupPointsPageLoadState,
  PickupPointsRequestStatus,
} from '../interfaces/pickup-points-page'
import type { PickupPointMarkersCollection } from '../interfaces/pickup-points-response'

export const getPickupPointsRequestStatus = (
  loadState: PickupPointsPageLoadState,
  pickupPointsCollection: PickupPointMarkersCollection | null,
  activeSearchValue: string,
  bootstrapPageSize: number,
): PickupPointsRequestStatus => {
  const activeSearchLabel = activeSearchValue ? ` for "${activeSearchValue}"` : ''

  if (loadState.errorMessage) {
    return {
      badgeColor: 'red',
      badgeLabel: 'Load failed',
      helperText: loadState.errorMessage,
    }
  }

  if (loadState.isInitialLoading) {
    return {
      badgeColor: 'blue',
      badgeLabel: 'Loading area',
      helperText: `Starting 2 parallel marker requests of ${bootstrapPageSize} for the current bounding box${activeSearchLabel}.`,
    }
  }

  if (loadState.isBackgroundPending) {
    return {
      badgeColor: 'indigo',
      badgeLabel: 'Queued more',
      helperText: `Initial markers are ready. More requests will start if the map stays idle${activeSearchLabel}.`,
    }
  }

  if (loadState.isBackgroundLoading) {
    return {
      badgeColor: 'cyan',
      badgeLabel: 'Loading more',
      helperText: `Continuing with 2 parallel requests of 300 for the same bounding box${activeSearchLabel}.`,
    }
  }

  if (loadState.isNearbyLoading) {
    return {
      badgeColor: 'grape',
      badgeLabel: 'Loading nearby',
      helperText: `The map is idle, so nearby bounding boxes are loading and merging into the current area${activeSearchLabel}.`,
    }
  }

  return {
    badgeColor: 'teal',
    badgeLabel: 'Area ready',
    helperText: `Loaded ${pickupPointsCollection?.loadedCount ?? 0} unique markers for the active area${activeSearchLabel}.`,
  }
}

export const getSelectedPickupPointText = (
  selectedPickupPoint: PickupPointDetailCardData | null,
): string | null => {
  if (!selectedPickupPoint) {
    return null
  }

  const addressText = selectedPickupPoint.address
    ? `${selectedPickupPoint.address.addressLine1}, ${selectedPickupPoint.address.city}`
    : null

  return addressText
    ? `Selected pickup point: ${selectedPickupPoint.name || selectedPickupPoint.id} - ${addressText}`
    : `Selected pickup point: ${selectedPickupPoint.name || selectedPickupPoint.id}`
}
