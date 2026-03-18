import { ClientError, request, type RequestDocument, type Variables } from 'graphql-request'
import { env } from '../../config/env'
import { createApiError } from './api-error'

export interface GraphqlRequestOptions {
  signal?: AbortSignal
}

export type GraphqlVariables = Variables

const mapGraphQlError = (error: unknown): Error => {
  if (error instanceof ClientError) {
    const message =
      error.response.errors?.find((entry) => typeof entry.message === 'string')?.message ??
      'GraphQL request failed.'

    return createApiError(message, {
      cause: error,
      status: error.response.status,
    })
  }

  if (error instanceof Error) {
    return error
  }

  return new Error('Unknown API error.')
}

export const graphqlRequest = async <TResponse>(
  query: RequestDocument,
  params?: GraphqlVariables,
  requestOptions: GraphqlRequestOptions = {},
): Promise<TResponse> => {
  try {
    return await request<TResponse>({
      url: env.backendUrl,
      document: query,
      variables: params,
      signal: requestOptions.signal,
    })
  } catch (error) {
    throw mapGraphQlError(error)
  }
}
