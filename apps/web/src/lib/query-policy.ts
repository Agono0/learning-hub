import { HubApiError, isTimeoutError } from './transport'

/**
 * Retry policy for React Query reads.
 *
 * The default retries everything three times, which is wrong in both directions:
 * a 401 or a 404 is not going to change, so retrying it delays the honest error by
 * seconds and shows a spinner over a decision the app has already been told; and a
 * request that timed out has usually already been retried inside the transport's
 * deadline, so retrying it again doubles the wait the user sits through.
 *
 * A network blip with a working connection is the one case worth retrying, and it is
 * worth retrying exactly twice. Offline, retrying is pointless until the connection
 * returns, so the query fails fast and the UI can say "offline" instead of spinning.
 */
export const MAX_NETWORK_RETRIES = 2
export const MAX_TIMEOUT_RETRIES = 1

/** A 4xx is the server telling us something that will not change on a second ask. */
export function isClientError(error: unknown): boolean {
  return error instanceof HubApiError && error.status >= 400 && error.status < 500
}

/** True when the error came from the network leg, not from the server's answer. */
export function isNetworkError(error: unknown): boolean {
  if (error instanceof HubApiError) return false
  if (error instanceof Error) {
    return error.name === 'TypeError' || error.name === 'AbortError' || 'cause' in error
  }
  return false
}

/**
 * `failureCount` is React Query's count of attempts already made (0 on the first
 * failure). Returns whether another attempt is worth making.
 */
export function shouldRetryQuery(failureCount: number, error: unknown, online: boolean): boolean {
  if (!online) return false
  if (isClientError(error)) return false
  if (isTimeoutError(error)) return failureCount < MAX_TIMEOUT_RETRIES
  if (isNetworkError(error)) return failureCount < MAX_NETWORK_RETRIES
  // A 5xx is the server failing at something transient far more often than not.
  if (error instanceof HubApiError) return failureCount < MAX_NETWORK_RETRIES
  return false
}

function onlineNow(): boolean {
  if (typeof navigator === 'undefined') return true
  return navigator.onLine !== false
}

/** Shared query defaults: the read policy above, plus a longer cache life for back-navigation. */
export const QUERY_DEFAULTS = {
  staleTime: 5_000,
  // Ten minutes of cache: going back to a list you just left paints instantly and
  // revalidates in the background instead of blocking on a spinner.
  gcTime: 10 * 60_000,
  refetchOnWindowFocus: false,
  // Coming back from offline is exactly when cached data is most likely stale.
  refetchOnReconnect: true,
  retry: (failureCount: number, error: unknown) =>
    shouldRetryQuery(failureCount, error, onlineNow()),
} as const
