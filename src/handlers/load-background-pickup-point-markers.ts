import type { PickupPointsRequest } from '../interfaces/pickup-points-request'
import type { PickupPointMarkersCollection } from '../interfaces/pickup-points-response'
import { getPickupPointMarkersPage } from '../services/api/pickup-points'
import {
  createPickupPointMarkersCollection,
  mergePickupPointMarkersCollections,
} from './pickup-point-markers-collection'

const INITIAL_BOOTSTRAP_PAGE_SIZE = 500
const INITIAL_BOOTSTRAP_PAGES = 2
const BACKGROUND_MARKER_PAGE_SIZE = 300
const BACKGROUND_PARALLEL_PAGES = 2

interface LoadBackgroundPickupPointMarkersRequest extends PickupPointsRequest {
  bootstrapPageSize?: number
  bootstrapPagesCount?: number
  totalCount: number
}

interface LoadBackgroundPickupPointMarkersOptions {
  onProgress?: (collection: PickupPointMarkersCollection) => void
}

const getBackgroundStartingPage = (
  pageSize: number,
  bootstrapPageSize: number,
  bootstrapPagesCount: number,
): number => {
  const bootstrapLoadedCount = bootstrapPageSize * bootstrapPagesCount

  return Math.floor(bootstrapLoadedCount / pageSize) + 1
}

export const loadBackgroundPickupPointMarkers = async (
  request: LoadBackgroundPickupPointMarkersRequest,
  options: LoadBackgroundPickupPointMarkersOptions = {},
): Promise<PickupPointMarkersCollection | null> => {
  const {
    totalCount,
    bootstrapPageSize = INITIAL_BOOTSTRAP_PAGE_SIZE,
    bootstrapPagesCount = INITIAL_BOOTSTRAP_PAGES,
    ...pickupPointsRequest
  } = request
  const first = pickupPointsRequest.first ?? BACKGROUND_MARKER_PAGE_SIZE
  const lastPage = Math.ceil(totalCount / first)
  let nextPage =
    pickupPointsRequest.page ?? getBackgroundStartingPage(first, bootstrapPageSize, bootstrapPagesCount)
  let aggregatedCollection: PickupPointMarkersCollection | null = null

  while (nextPage <= lastPage) {
    const pageNumbers = Array.from({ length: BACKGROUND_PARALLEL_PAGES }, (_, index) => nextPage + index).filter(
      (pageNumber) => pageNumber <= lastPage,
    )

    const settledResults = await Promise.allSettled(
      pageNumbers.map((page) =>
        getPickupPointMarkersPage({
          ...pickupPointsRequest,
          first,
          page,
        }),
      ),
    )

    const failedPages: number[] = []
    let firstBatchError: unknown = null

    settledResults.forEach((result, index) => {
      const pageNumber = pageNumbers[index]

      if (result.status === 'rejected') {
        failedPages.push(pageNumber)
        firstBatchError ??= result.reason
        return
      }

      const pageCollection = createPickupPointMarkersCollection([result.value])

      aggregatedCollection = mergePickupPointMarkersCollections(aggregatedCollection, pageCollection)

      if (aggregatedCollection) {
        options.onProgress?.(aggregatedCollection)
      }
    })

    if (failedPages.length > 0) {
      throw firstBatchError instanceof Error
        ? firstBatchError
        : new Error('Failed to load one or more background pickup point pages.')
    }

    nextPage += BACKGROUND_PARALLEL_PAGES
  }

  return aggregatedCollection
}
