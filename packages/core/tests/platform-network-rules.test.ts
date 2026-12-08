/**
 * Network client rules (spec 25, PLAT-754..761).
 *
 * The four answers a client has to get right and cannot guess at the call site: what kind of failure
 * this is (a TLS problem is not an offline device, and a captive portal is not a server error),
 * whether to retry it (TLS never, a mutating request only with an idempotency key, 4xx never
 * unchanged), whether the device or the server is the one that is down, and what a metric is allowed
 * to remember (the host, never the path or query).
 *
 * Pure and clock-injected: every instant here is a number the test passes in.
 */
import { describe, expect, it } from 'vitest'
import {
  FLAP_LIMIT,
  FLAP_WINDOW_MS,
  RETRY_POLICIES,
  SLOW_REQUEST_MS,
  allowsInsecureContinue,
  applyConnectivity,
  buildRequestMetric,
  classifyFailure,
  connectivityFrom,
  countsAsServerError,
  decideRetry,
  idempotencyKey,
  isTlsFailure,
  isWaitingState,
} from '../src/platform-network/network'

describe('classifying a failure', () => {
  it('reads the certificate codes as the distinct TLS kinds they are', () => {
    expect(classifyFailure({ code: 'CERT_HAS_EXPIRED' })).toBe('tls_expired')
    expect(classifyFailure({ message: 'certificate has expired' })).toBe('tls_expired')
    expect(classifyFailure({ code: 'ERR_CERT_REVOKED' })).toBe('tls_revoked')
    expect(classifyFailure({ code: 'ERR_CERT_COMMON_NAME_INVALID' })).toBe('tls_mismatch')
    expect(classifyFailure({ code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' })).toBe('tls_untrusted')
    expect(classifyFailure({ code: 'PINNING_FAIL' })).toBe('tls_pin_failed')
  })

  it('reads an untrusted chain from a private root as interception, not as a bad certificate', () => {
    expect(classifyFailure({ code: 'SELF_SIGNED_CERT_IN_CHAIN', privateRootIssuer: true })).toBe(
      'tls_intercepted',
    )
    // The same code without a known interception issuer stays a plain trust failure.
    expect(classifyFailure({ code: 'SELF_SIGNED_CERT_IN_CHAIN' })).toBe('tls_untrusted')
  })

  it('reads a proxy demand and a portal login page as their own kinds', () => {
    expect(classifyFailure({ status: 407 })).toBe('proxy_auth')
    expect(classifyFailure({ status: 200, contentType: 'text/html; charset=utf-8' })).toBe(
      'captive_portal',
    )
    // A redirect to a login page is still a portal, not a server answer.
    expect(classifyFailure({ status: 302, contentType: 'TEXT/HTML' })).toBe('captive_portal')
    // JSON from a 200 is an ordinary answer.
    expect(classifyFailure({ status: 200, contentType: 'application/json' })).toBe('other')
  })

  it('tells a timeout, an unreachable network and a failing server apart', () => {
    expect(classifyFailure({ code: 'ETIMEDOUT' })).toBe('timeout')
    expect(classifyFailure({ message: 'The operation timed out' })).toBe('timeout')
    expect(classifyFailure({ code: 'ENOTFOUND' })).toBe('offline')
    expect(classifyFailure({ message: 'Failed to fetch' })).toBe('offline')
    expect(classifyFailure({ status: 503 })).toBe('server_down')
    expect(classifyFailure({ status: 404 })).toBe('other')
    expect(classifyFailure({})).toBe('other')
  })

  it('checks the certificate before the status, because a broken chain is the cause', () => {
    expect(classifyFailure({ code: 'CERT_HAS_EXPIRED', status: 503 })).toBe('tls_expired')
  })

  it('marks only the TLS kinds as TLS, and never offers an insecure continue', () => {
    expect(isTlsFailure('tls_expired')).toBe(true)
    expect(isTlsFailure('tls_intercepted')).toBe(true)
    expect(isTlsFailure('proxy_auth')).toBe(false)
    expect(isTlsFailure('offline')).toBe(false)
    expect(allowsInsecureContinue('tls_expired')).toBe(false)
    expect(allowsInsecureContinue('offline')).toBe(false)
  })

  it('counts a failing server and a timeout as server errors, not a portal or an offline device', () => {
    expect(countsAsServerError('server_down')).toBe(true)
    expect(countsAsServerError('timeout')).toBe(true)
    expect(countsAsServerError('captive_portal')).toBe(false)
    expect(countsAsServerError('offline')).toBe(false)
  })

  it('puts a portal and an offline device in a waiting state rather than an error state', () => {
    expect(isWaitingState('captive_portal')).toBe(true)
    expect(isWaitingState('offline')).toBe(true)
    expect(isWaitingState('timeout')).toBe(false)
  })
})

describe('deciding a retry', () => {
  it('backs off exponentially inside the class budget and stops at it', () => {
    expect(RETRY_POLICIES.read.maxAttempts).toBe(3)
    expect(decideRetry({ cls: 'read', attempt: 0, status: 503, hasIdempotencyKey: false })).toEqual(
      {
        retry: true,
        delayMs: 500,
      },
    )
    expect(decideRetry({ cls: 'read', attempt: 1, status: 503, hasIdempotencyKey: false })).toEqual(
      {
        retry: true,
        delayMs: 1000,
      },
    )
    // The third attempt is the last one: the budget refuses before any policy runs.
    expect(decideRetry({ cls: 'read', attempt: 2, status: 503, hasIdempotencyKey: false })).toEqual(
      {
        retry: false,
        reason: 'budget',
      },
    )
  })

  it('honours Retry-After but never past the class ceiling', () => {
    expect(
      decideRetry({
        cls: 'read',
        attempt: 0,
        status: 429,
        hasIdempotencyKey: false,
        retryAfterMs: 5000,
      }),
    ).toEqual({ retry: true, delayMs: 5000 })
    expect(
      decideRetry({
        cls: 'read',
        attempt: 0,
        status: 503,
        hasIdempotencyKey: false,
        retryAfterMs: 999_999,
      }),
    ).toEqual({ retry: true, delayMs: RETRY_POLICIES.read.maxMs })
  })

  it('never retries a TLS failure, whatever the status says', () => {
    expect(
      decideRetry({ cls: 'read', attempt: 0, failure: 'tls_expired', hasIdempotencyKey: true }),
    ).toEqual({ retry: false, reason: 'tls' })
  })

  it('never retries a 4xx unchanged, but does retry 408 and 429', () => {
    expect(decideRetry({ cls: 'read', attempt: 0, status: 400, hasIdempotencyKey: false })).toEqual(
      { retry: false, reason: 'client_error' },
    )
    expect(decideRetry({ cls: 'read', attempt: 0, status: 404, hasIdempotencyKey: false })).toEqual(
      { retry: false, reason: 'client_error' },
    )
    expect(decideRetry({ cls: 'read', attempt: 0, status: 408, hasIdempotencyKey: false })).toEqual(
      {
        retry: true,
        delayMs: 500,
      },
    )
    expect(decideRetry({ cls: 'read', attempt: 0, status: 429, hasIdempotencyKey: false })).toEqual(
      {
        retry: true,
        delayMs: 500,
      },
    )
  })

  it('retries a mutation only when it carries an idempotency key', () => {
    expect(
      decideRetry({ cls: 'mutate', attempt: 0, status: 503, hasIdempotencyKey: false }),
    ).toEqual({ retry: false, reason: 'unsafe_without_key' })
    expect(
      decideRetry({ cls: 'mutate', attempt: 0, status: 503, hasIdempotencyKey: true }),
    ).toEqual({ retry: true, delayMs: 500 })
  })

  it('retries a network failure and refuses anything that is not transient', () => {
    expect(
      decideRetry({ cls: 'read', attempt: 0, failure: 'offline', hasIdempotencyKey: false }),
    ).toEqual({ retry: true, delayMs: 500 })
    expect(
      decideRetry({ cls: 'read', attempt: 0, failure: 'other', hasIdempotencyKey: false }),
    ).toEqual({ retry: false, reason: 'not_retryable' })
  })

  it('gives a background sync and an upload more attempts than a read', () => {
    expect(RETRY_POLICIES.background.maxAttempts).toBe(5)
    expect(RETRY_POLICIES.upload.maxAttempts).toBe(4)
    expect(
      decideRetry({ cls: 'upload', attempt: 3, status: 503, hasIdempotencyKey: false }),
    ).toEqual({ retry: false, reason: 'budget' })
    expect(
      decideRetry({ cls: 'upload', attempt: 2, status: 503, hasIdempotencyKey: false }),
    ).toEqual({ retry: true, delayMs: 4000 })
  })
})

describe('whether the device or the server is down', () => {
  it('needs the platform signal and the probe to agree before calling the device offline', () => {
    expect(
      connectivityFrom({ platformOnline: false, probeReachable: false, apiReachable: false }),
    ).toBe('offline')
    // The platform says offline but the probe got through: not offline.
    expect(
      connectivityFrom({ platformOnline: false, probeReachable: true, apiReachable: true }),
    ).toBe('online')
  })

  it('blames the server when the network answers and the API does not', () => {
    expect(
      connectivityFrom({ platformOnline: true, probeReachable: true, apiReachable: false }),
    ).toBe('server_down')
  })
})

describe('holding the state while the connection flaps', () => {
  it('keeps a change when the link is quiet', () => {
    const out = applyConnectivity({ stable: 'online', transitions: [] }, 'offline', 1_000)
    expect(out.changed).toBe(true)
    expect(out.state.stable).toBe('offline')
    expect(out.state.transitions).toEqual([1_000])
  })

  it('reports no change when the observation matches the state', () => {
    const out = applyConnectivity({ stable: 'online', transitions: [] }, 'online', 1_000)
    expect(out.changed).toBe(false)
    expect(out.state.transitions).toEqual([])
  })

  it('stops following the changes once the window has seen four of them', () => {
    const first = applyConnectivity({ stable: 'online', transitions: [] }, 'offline', 1_000).state
    const second = applyConnectivity(first, 'online', 2_000).state
    const third = applyConnectivity(second, 'offline', 3_000).state
    const fourth = applyConnectivity(third, 'online', 4_000)
    expect(FLAP_LIMIT).toBe(4)
    expect(fourth.changed).toBe(false)
    // The visible state stays where it was: the link is flapping, not settled.
    expect(fourth.state.stable).toBe('offline')
  })

  it('forgets transitions older than the window', () => {
    const out = applyConnectivity({ stable: 'online', transitions: [0] }, 'offline', FLAP_WINDOW_MS)
    expect(out.changed).toBe(true)
    expect(out.state.transitions).toEqual([FLAP_WINDOW_MS])
  })
})

describe('the request metric', () => {
  it('keeps the host and drops the path, the query and the body', () => {
    const metric = buildRequestMetric({
      url: 'https://API.Example.com/v1/notes/42?token=secret#frag',
      cls: 'read',
      latencyMs: 120,
      outcome: 'ok',
    })
    expect(metric).toEqual({
      host: 'api.example.com',
      cls: 'read',
      latencyMs: 120,
      outcome: 'ok',
      slow: false,
    })
    expect(Object.keys(metric).sort()).toEqual(['cls', 'host', 'latencyMs', 'outcome', 'slow'])
    expect(JSON.stringify(metric)).not.toContain('secret')
    expect(JSON.stringify(metric)).not.toContain('notes')
  })

  it('marks a slow request past five seconds and rounds the latency', () => {
    expect(SLOW_REQUEST_MS).toBe(5000)
    expect(
      buildRequestMetric({ url: 'https://a.test/', cls: 'read', latencyMs: 5001, outcome: 'ok' })
        .slow,
    ).toBe(true)
    expect(
      buildRequestMetric({ url: 'https://a.test/', cls: 'read', latencyMs: 5000, outcome: 'ok' })
        .slow,
    ).toBe(false)
    expect(
      buildRequestMetric({ url: 'https://a.test/', cls: 'read', latencyMs: 5000.6, outcome: 'ok' })
        .latencyMs,
    ).toBe(5001)
  })

  it('keeps nothing from an address it cannot parse, and no negative latency', () => {
    expect(
      buildRequestMetric({ url: 'not a url', cls: 'read', latencyMs: -5, outcome: 'offline' }),
    ).toEqual({ host: 'unknown', cls: 'read', latencyMs: 0, outcome: 'offline', slow: false })
    expect(
      buildRequestMetric({
        url: 'https://a.test/',
        cls: 'read',
        latencyMs: Number.NaN,
        outcome: 'ok',
      }).latencyMs,
    ).toBe(0)
  })
})

describe('the idempotency key', () => {
  it('is one stable key from the hex it is given, stripped and lowercased', () => {
    expect(idempotencyKey('ABCD-ef12')).toBe('idem-abcdef12')
  })

  it('keeps at most thirty-two hex characters', () => {
    const key = idempotencyKey('a'.repeat(40))
    expect(key).toBe(`idem-${'a'.repeat(32)}`)
  })
})
