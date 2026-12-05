/** Spec 26 DISC-062 rules 1 to 4: scan and query rate limiting. */
import { describe, expect, it } from 'vitest'
import {
  BACKOFF_BASE_MS,
  BACKOFF_CAP_MS,
  MANUAL_REFRESH_INTERVAL_MS,
  QueryLimiter,
  backoffFor,
} from '../src/discovery/querier'

const t0 = Date.parse('2026-12-01T22:00:00Z')

describe('manual refresh bursts (rule 1)', () => {
  it('allows one refresh per window and reports the wait', () => {
    const limiter = new QueryLimiter()
    expect(limiter.decide('manual_refresh', t0).allowed).toBe(true)
    const blocked = limiter.decide('manual_refresh', t0 + 1_000)
    expect(blocked).toEqual({
      allowed: false,
      action: 'wait',
      retryAfterMs: MANUAL_REFRESH_INTERVAL_MS - 1_000,
      ignoredPeerIntent: false,
    })
    expect(limiter.decide('manual_refresh', t0 + MANUAL_REFRESH_INTERVAL_MS).allowed).toBe(true)
  })

  it('always allows a scheduled scan, which is the duty-cycled path', () => {
    const limiter = new QueryLimiter()
    limiter.decide('manual_refresh', t0)
    expect(limiter.decide('scheduled_scan', t0 + 1).allowed).toBe(true)
  })
})

describe('known-service backoff (rule 2)', () => {
  it('doubles from the base and caps', () => {
    expect(backoffFor(0)).toBe(BACKOFF_BASE_MS)
    expect(backoffFor(1)).toBe(BACKOFF_BASE_MS)
    expect(backoffFor(2)).toBe(BACKOFF_BASE_MS * 2)
    expect(backoffFor(3)).toBe(BACKOFF_BASE_MS * 4)
    expect(backoffFor(50)).toBe(BACKOFF_CAP_MS)
  })
})

describe('pull to refresh during a scan (rule 3)', () => {
  it('restarts the scan window instead of stacking a query', () => {
    const limiter = new QueryLimiter()
    limiter.noteScanStarted(t0)
    expect(limiter.decide('pull_to_refresh', t0 + 500)).toEqual({
      allowed: true,
      action: 'restart_window',
      retryAfterMs: 0,
      ignoredPeerIntent: false,
    })
  })

  it('behaves like a manual refresh when no scan is running', () => {
    const limiter = new QueryLimiter()
    limiter.noteScanStarted(t0)
    limiter.noteScanEnded()
    expect(limiter.decide('pull_to_refresh', t0 + 1).action).toBe('query')
    expect(limiter.decide('pull_to_refresh', t0 + 2).action).toBe('wait')
  })
})

describe('peer storms never raise this device rate (rule 4)', () => {
  it('ignores a peer request outright', () => {
    const limiter = new QueryLimiter()
    expect(limiter.decide('peer_request', t0)).toEqual({
      allowed: false,
      action: 'wait',
      retryAfterMs: 0,
      ignoredPeerIntent: true,
    })
    // And it does not consume the manual budget either.
    expect(limiter.decide('manual_refresh', t0).allowed).toBe(true)
  })
})
