export type ApiError = Error & {
  name: 'ApiError'
  status: number | undefined
}

interface CreateApiErrorOptions {
  cause?: unknown
  status?: number
}

export const createApiError = (
  message: string,
  options: CreateApiErrorOptions = {},
): ApiError => {
  const error = new Error(message, { cause: options.cause }) as ApiError

  error.name = 'ApiError'
  error.status = options.status

  return error
}

export const isApiError = (error: unknown): error is ApiError => {
  return error instanceof Error && error.name === 'ApiError'
}
