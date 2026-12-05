import { describe, expect, it } from 'vitest'
import { HubApiError, isTimeoutError } from '@/lib/transport'
import {
  MAX_NETWORK_RETRIES,
  MAX_TIMEOUT_RETRIES,
  QUERY_DEFAULTS,
  isClientError,
  shouldRetryQuery,
} from '@/lib/query-policy'

/**
 * The retry policy decides how long a user stares at a spinner over a decision the
 * server has already made. These pin the four cases that were wrong under the default
 * "retry three times no matter what".
 */
function timeoutError(): HubApiError {
  const err = new HubApiError(0, 'Request timed out after 30s')
  err.code = 'timeout'
  return err
}

describe('query retry policy', () => {
  it('never retries a 4xx: the answer will not change', () => {
    for (const status of [400, 401, 403, 404, 422]) {
      const err = new HubApiError(status, `status ${status}`)
      expect(isClientError(err)).toBe(true)
      expect(shouldRetryQuery(0, err, true)).toBe(false)
    }
  })

  it('retries a 5xx twice and then stops', () => {
    const err = new HubApiError(503, 'unavailable')
    expect(shouldRetryQuery(0, err, true)).toBe(true)
    expect(shouldRetryQuery(MAX_NETWORK_RETRIES - 1, err, true)).toBe(true)
    expect(shouldRetryQuery(MAX_NETWORK_RETRIES, err, true)).toBe(false)
  })

  it('retries a deadline once, not twice', () => {
    const err = timeoutError()
    expect(isTimeoutError(err)).toBe(true)
    expect(shouldRetryQuery(0, err, true)).toBe(true)
    expect(shouldRetryQuery(MAX_TIMEOUT_RETRIES, err, true)).toBe(false)
  })

  it('does not retry anything while offline', () => {
    expect(shouldRetryQuery(0, new TypeError('Failed to fetch'), false)).toBe(false)
    expect(shouldRetryQuery(0, new HubApiError(503, 'unavailable'), false)).toBe(false)
  })

  it('retries a network failure while online', () => {
    expect(shouldRetryQuery(0, new TypeError('Failed to fetch'), true)).toBe(true)
  })

  it('the shared defaults are the policy above, not the library default', () => {
    expect(QUERY_DEFAULTS.retry).toBeTypeOf('function')
    expect(QUERY_DEFAULTS.refetchOnReconnect).toBe(true)
    expect(QUERY_DEFAULTS.refetchOnWindowFocus).toBe(false)
    expect(QUERY_DEFAULTS.gcTime).toBeGreaterThan(5 * 60_000)
  })
})
