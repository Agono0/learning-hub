/** Spec 26 LSYN-061: per-peer session rate limits. */
import { describe, expect, it } from 'vitest'
import {
  PEER_FAILURE_COOLDOWN_MS,
  PEER_SESSION_INTERVAL_MS,
  PeerSessionLimiter,
} from '../src/local-sync/rate-limits'

const now = Date.parse('2026-12-01T22:00:00Z')

describe('one session at a time (rule 1)', () => {
  it('refuses a second session while one is active', () => {
    const limiter = new PeerSessionLimiter()
    expect(limiter.canStart('peer-a', now).allowed).toBe(true)
    limiter.begin('peer-a')
    expect(limiter.canStart('peer-a', now + 1)).toEqual({
      allowed: false,
      reason: 'session_active',
      retryAfterMs: 0,
    })
    expect(limiter.activePeers()).toEqual(['peer-a'])
  })

  it('refuses a re-request inside the minute after completion', () => {
    const limiter = new PeerSessionLimiter()
    limiter.begin('peer-a')
    limiter.complete('peer-a', now)
    const blocked = limiter.canStart('peer-a', now + 30_000)
    expect(blocked.reason).toBe('too_soon_after_completion')
    expect(blocked.retryAfterMs).toBe(PEER_SESSION_INTERVAL_MS - 30_000)
    expect(limiter.canStart('peer-a', now + PEER_SESSION_INTERVAL_MS).allowed).toBe(true)
  })
})

describe('failure cooldown (rule 2)', () => {
  it('applies the cooldown after a failed session', () => {
    const limiter = new PeerSessionLimiter()
    limiter.begin('peer-a')
    limiter.fail('peer-a', now, 120_000)
    expect(limiter.canStart('peer-a', now + 60_000)).toEqual({
      allowed: false,
      reason: 'failure_cooldown',
      retryAfterMs: 60_000,
    })
    expect(limiter.canStart('peer-a', now + 120_000).allowed).toBe(true)
  })

  it('uses the default cooldown when the caller passes none', () => {
    const limiter = new PeerSessionLimiter()
    limiter.begin('peer-a')
    limiter.fail('peer-a', now)
    expect(limiter.canStart('peer-a', now + PEER_FAILURE_COOLDOWN_MS - 1).reason).toBe(
      'failure_cooldown',
    )
  })
})

describe('the user overrides peer-side limits (rule 3)', () => {
  it('lets a manual sync start during the completion interval', () => {
    const limiter = new PeerSessionLimiter()
    limiter.begin('peer-a')
    limiter.complete('peer-a', now)
    expect(limiter.canStart('peer-a', now + 1, { manual: true })).toEqual({
      allowed: true,
      reason: 'manual_override',
      retryAfterMs: 0,
    })
  })

  it('never starts a second session even manually', () => {
    const limiter = new PeerSessionLimiter()
    limiter.begin('peer-a')
    expect(limiter.canStart('peer-a', now, { manual: true }).reason).toBe('session_active')
  })
})

describe('limits are per pair (rule 4)', () => {
  it('does not let one peer slow another', () => {
    const limiter = new PeerSessionLimiter()
    limiter.begin('peer-a')
    expect(limiter.canStart('peer-b', now).allowed).toBe(true)
    limiter.complete('peer-a', now)
    expect(limiter.canStart('peer-b', now).allowed).toBe(true)
  })

  it('forgets a peer when it is unpaired', () => {
    const limiter = new PeerSessionLimiter()
    limiter.begin('peer-a')
    limiter.forget('peer-a')
    expect(limiter.canStart('peer-a', now).allowed).toBe(true)
    expect(limiter.activePeers()).toEqual([])
  })
})
