import { describe, expect, it } from 'vitest'
import {
  FLAP_WINDOW_MS,
  allowsInsecureContinue,
  applyConnectivity,
  buildRequestMetric,
  classifyFailure,
  connectivityFrom,
  countsAsServerError,
  decideRetry,
  idempotencyKey,
  isWaitingState,
  type FlapState,
} from '../src/platform-network'

describe('classifyFailure', () => {
  it('gives each TLS failure its own kind and never offers insecure continue', () => {
    expect(classifyFailure({ code: 'CERT_HAS_EXPIRED' })).toBe('tls_expired')
    expect(classifyFailure({ code: 'ERR_CERT_REVOKED' })).toBe('tls_revoked')
    expect(classifyFailure({ code: 'ERR_TLS_CERT_ALTNAME_INVALID', message: 'altnames' })).toBe(
      'tls_mismatch',
    )
    expect(classifyFailure({ code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' })).toBe('tls_untrusted')
    expect(classifyFailure({ code: 'SELF_SIGNED_CERT_IN_CHAIN', privateRootIssuer: true })).toBe(
      'tls_intercepted',
    )
    expect(classifyFailure({ message: 'pin mismatch' })).toBe('tls_pin_failed')
    expect(allowsInsecureContinue('tls_expired')).toBe(false)
  })

  it('separates proxy auth, portal, offline, timeout and server errors', () => {
    expect(classifyFailure({ status: 407 })).toBe('proxy_auth')
    expect(classifyFailure({ status: 200, contentType: 'text/html; charset=utf-8' })).toBe(
      'captive_portal',
    )
    expect(classifyFailure({ status: 200, contentType: 'application/json' })).toBe('other')
    expect(classifyFailure({ code: 'ENOTFOUND' })).toBe('offline')
    expect(classifyFailure({ message: 'Failed to fetch' })).toBe('offline')
    expect(classifyFailure({ code: 'ETIMEDOUT' })).toBe('timeout')
    expect(classifyFailure({ status: 503 })).toBe('server_down')
    expect(classifyFailure({})).toBe('other')
  })

  it('does not count a portal or an offline device as a server error', () => {
    expect(countsAsServerError('captive_portal')).toBe(false)
    expect(countsAsServerError('offline')).toBe(false)
    expect(countsAsServerError('server_down')).toBe(true)
    expect(isWaitingState('captive_portal')).toBe(true)
    expect(isWaitingState('server_down')).toBe(false)
  })
})

describe('decideRetry', () => {
  it('retries 5xx and network errors with exponential delay and respects Retry-After', () => {
    expect(decideRetry({ cls: 'read', attempt: 0, status: 503, hasIdempotencyKey: false })).toEqual(
      { retry: true, delayMs: 500 },
    )
    expect(
      decideRetry({ cls: 'read', attempt: 1, failure: 'offline', hasIdempotencyKey: false }),
    ).toEqual({ retry: true, delayMs: 1000 })
    expect(
      decideRetry({
        cls: 'read',
        attempt: 0,
        status: 429,
        retryAfterMs: 4000,
        hasIdempotencyKey: false,
      }),
    ).toEqual({ retry: true, delayMs: 4000 })
  })

  it('stops at the budget, on 4xx, on TLS and on unknown failures', () => {
    expect(decideRetry({ cls: 'read', attempt: 2, status: 503, hasIdempotencyKey: false })).toEqual(
      { retry: false, reason: 'budget' },
    )
    expect(decideRetry({ cls: 'read', attempt: 0, status: 404, hasIdempotencyKey: false })).toEqual(
      { retry: false, reason: 'client_error' },
    )
    expect(
      decideRetry({ cls: 'read', attempt: 0, failure: 'tls_expired', hasIdempotencyKey: false }),
    ).toEqual({ retry: false, reason: 'tls' })
    expect(
      decideRetry({ cls: 'read', attempt: 0, failure: 'other', hasIdempotencyKey: false }),
    ).toEqual({ retry: false, reason: 'not_retryable' })
  })

  it('retries a mutation only with an idempotency key', () => {
    expect(
      decideRetry({ cls: 'mutate', attempt: 0, status: 502, hasIdempotencyKey: false }),
    ).toEqual({ retry: false, reason: 'unsafe_without_key' })
    expect(
      decideRetry({ cls: 'mutate', attempt: 0, status: 502, hasIdempotencyKey: true }),
    ).toMatchObject({ retry: true })
  })

  it('caps the delay', () => {
    const d = decideRetry({ cls: 'background', attempt: 3, status: 500, hasIdempotencyKey: true })
    expect(d).toEqual({ retry: true, delayMs: 16000 })
    expect(
      decideRetry({
        cls: 'read',
        attempt: 0,
        status: 429,
        retryAfterMs: 999999,
        hasIdempotencyKey: false,
      }),
    ).toEqual({ retry: true, delayMs: 8000 })
  })
})

describe('connectivity', () => {
  it('needs both signals to call offline, and tells server-down from offline', () => {
    expect(
      connectivityFrom({ platformOnline: false, probeReachable: false, apiReachable: false }),
    ).toBe('offline')
    expect(
      connectivityFrom({ platformOnline: false, probeReachable: true, apiReachable: true }),
    ).toBe('online')
    expect(
      connectivityFrom({ platformOnline: true, probeReachable: false, apiReachable: false }),
    ).toBe('online')
    expect(
      connectivityFrom({ platformOnline: true, probeReachable: true, apiReachable: false }),
    ).toBe('server_down')
  })

  it('holds the visible state while the link flaps and settles after a quiet window', () => {
    let s: FlapState = { stable: 'online', transitions: [] }
    const seq: ('offline' | 'online')[] = ['offline', 'online', 'offline', 'online', 'offline']
    const changes: boolean[] = []
    seq.forEach((obs, i) => {
      const r = applyConnectivity(s, obs, i * 1000)
      s = r.state
      changes.push(r.changed)
    })
    expect(changes).toEqual([true, true, true, false, false])
    expect(s.stable).toBe('offline')
    const later = applyConnectivity(s, 'online', 10_000 + FLAP_WINDOW_MS)
    expect(later.changed).toBe(true)
    expect(later.state.stable).toBe('online')
  })
})

describe('metrics and keys', () => {
  it('keeps only the host, never the path, query or body', () => {
    const m = buildRequestMetric({
      url: 'https://API.Example.com/notes/secret-title?q=private',
      cls: 'read',
      latencyMs: 6200.4,
      outcome: 'ok',
    })
    expect(m).toEqual({
      host: 'api.example.com',
      cls: 'read',
      latencyMs: 6200,
      outcome: 'ok',
      slow: true,
    })
    expect(JSON.stringify(m)).not.toMatch(/secret|private/)
    expect(
      buildRequestMetric({
        url: 'not a url',
        cls: 'read',
        latencyMs: Number.NaN,
        outcome: 'offline',
      }),
    ).toMatchObject({ host: 'unknown', latencyMs: 0, slow: false })
  })

  it('builds a stable idempotency key from random hex', () => {
    expect(idempotencyKey('AB-12 cd34ef56ab78cd90ef12ab34cd56ef78ff')).toBe(
      'idem-ab12cd34ef56ab78cd90ef12ab34cd56',
    )
  })
})
