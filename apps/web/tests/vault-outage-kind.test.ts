/**
 * Which ENC-433 case a failed vault call is (spec 27).
 *
 * `errorCopy` owns the sentences; this is the classification that decides which one a person reads.
 * It did not exist before: the history client answered null for every failure and the controller
 * answered a boolean, so "no connection" and "the server refused this" were the same screen.
 *
 * Not run in the lane that wrote it (no local runs). Command:
 * `npx vitest run apps/web/tests/vault-outage-kind.test.ts`.
 */
import { describe, expect, it } from 'vitest'
import { HubApiError } from '../src/lib/transport'
import { outageKindFor } from '../src/lib/vault-outage'

describe('outageKindFor', () => {
  it('calls a 5xx the service having trouble, not a refusal', () => {
    expect(outageKindFor(new HubApiError(503, 'unavailable'))).toBe('service')
    expect(outageKindFor(new HubApiError(500, 'boom'))).toBe('service')
  })

  it('calls a 429 the service, because the answer is to wait rather than to contact support', () => {
    expect(outageKindFor(new HubApiError(429, 'slow down'))).toBe('service')
  })

  it('calls a 4xx a refusal, because the server answered and said no', () => {
    expect(outageKindFor(new HubApiError(403, 'forbidden'))).toBe('refused')
    expect(outageKindFor(new HubApiError(409, 'conflict'))).toBe('refused')
  })

  it('calls anything without an HTTP answer the network', () => {
    expect(outageKindFor(new TypeError('Failed to fetch'))).toBe('network')
    expect(outageKindFor(new DOMException('Aborted', 'AbortError'))).toBe('network')
    expect(outageKindFor(undefined)).toBe('network')
  })
})
