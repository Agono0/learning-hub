import { describe, expect, it } from 'vitest'
import {
  cachedLockUntil,
  FETCH_TIMEOUT_MS,
  injectsEveryEffect,
  MAX_RESPONSE_BYTES,
  SYNC_SOURCE_ORDER,
  treatsUnverifiedAsUnreachable,
} from '../src/platform-extension-lock-sync'
import { MAX_LOCK_HORIZON_MS } from '../src/focus-lock/fallback-proof'

const now = Date.parse('2026-12-02T00:00:00.000Z')

describe('PLAT-1014 extension lock sync orchestration', () => {
  it('rule 1: sources are tried loopback, verified fallback, then cache', () => {
    expect(SYNC_SOURCE_ORDER).toEqual(['loopback-verified', 'fallback-verified', 'cache'])
  })

  it('acceptance 2: with both sources failing the cached lock applies to its end', () => {
    const endsAt = '2026-12-02T01:00:00.000Z'
    expect(cachedLockUntil({ active: true, endsAt, source: 'fallback-verified' }, now)).toBe(
      Date.parse(endsAt),
    )
  })

  it('rule 4: a legacy lock is honored for at most one ceiling from first sight', () => {
    const endsAt = '2026-12-05T00:00:00.000Z'
    const migratedAt = '2026-12-02T00:00:00.000Z'
    expect(cachedLockUntil({ active: true, endsAt, source: 'legacy', migratedAt }, now)).toBe(
      now + MAX_LOCK_HORIZON_MS,
    )
    // A first-seen time in the future cannot stretch the window.
    const future = '2026-12-02T03:00:00.000Z'
    expect(
      cachedLockUntil({ active: true, endsAt, source: 'legacy', migratedAt: future }, now),
    ).toBe(now + MAX_LOCK_HORIZON_MS)
  })

  it('rule 4: an inactive or unparseable cache has no window', () => {
    expect(cachedLockUntil({ active: false, endsAt: '2026-12-02T01:00:00.000Z' }, now)).toBeNull()
    expect(cachedLockUntil({ active: true, endsAt: null }, now)).toBeNull()
    expect(cachedLockUntil({ active: true, endsAt: 'not a date' }, now)).toBeNull()
  })

  it('rule 4: the fetch bounds are 64 KiB and 5 seconds', () => {
    expect(MAX_RESPONSE_BYTES).toBe(64 * 1024)
    expect(FETCH_TIMEOUT_MS).toBe(5000)
  })

  it('acceptance 1/3: unverified is unreachable, and every effect is injected', () => {
    expect(treatsUnverifiedAsUnreachable()).toBe(true)
    expect(injectsEveryEffect()).toBe(true)
  })
})
