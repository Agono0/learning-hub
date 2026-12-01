/**
 * Refresh, caching and staleness (spec 06.06 DSG-502): a policy per widget, a 30 s floor, no fetch
 * while hidden, one request per identical query and a stale chip instead of a blank widget.
 */
import { describe, expect, it } from 'vitest'
import {
  clearsOnSignOut,
  dedupeRequests,
  intervalFor,
  isStale,
  keepOnFailure,
  MIN_INTERVAL_MS,
  POLICY_INTERVAL_MS,
  requestKey,
  shouldFetch,
  showsStaleChip,
} from '../src/designer/refresh'

describe('refresh policies (DSG-502 rules 1, 7)', () => {
  it('knows the four policies and their intervals', () => {
    expect(POLICY_INTERVAL_MS.live).toBe(30_000)
    expect(POLICY_INTERVAL_MS.frequent).toBe(300_000)
    expect(POLICY_INTERVAL_MS.daily).toBe(86_400_000)
    expect(POLICY_INTERVAL_MS.manual).toBeNull()
  })

  it('never lets a caller ask faster than the policy or faster than 30 s', () => {
    expect(intervalFor('live')).toBe(MIN_INTERVAL_MS)
    expect(intervalFor('frequent', 10_000)).toBe(MIN_INTERVAL_MS)
    expect(intervalFor('daily', 60_000)).toBe(60_000)
    expect(intervalFor('daily', 90_000_000)).toBe(POLICY_INTERVAL_MS.daily)
    expect(intervalFor('manual')).toBeNull()
  })

  it('marks data stale past its interval and never for manual', () => {
    expect(isStale('live', 30_000)).toBe(false)
    expect(isStale('live', 30_001)).toBe(true)
    expect(isStale('manual', 10 * 86_400_000)).toBe(false)
  })

  it('shows the age chip only past twice the interval', () => {
    expect(showsStaleChip('live', 60_000)).toBe(false)
    expect(showsStaleChip('live', 60_001)).toBe(true)
  })
})

describe('when a widget fetches (DSG-502 rule 2)', () => {
  const now = 1_700_000_000_000

  it('does not fetch while hidden, whatever the policy says', () => {
    expect(shouldFetch({ visible: false, policy: 'live', lastFetchedAt: null, now })).toBe(false)
  })

  it('fetches on first sight and then per policy', () => {
    expect(shouldFetch({ visible: true, policy: 'live', lastFetchedAt: null, now })).toBe(true)
    expect(shouldFetch({ visible: true, policy: 'live', lastFetchedAt: now - 29_000, now })).toBe(
      false,
    )
    expect(shouldFetch({ visible: true, policy: 'live', lastFetchedAt: now - 30_000, now })).toBe(
      true,
    )
  })

  it('never fetches on its own under manual', () => {
    expect(
      shouldFetch({ visible: true, policy: 'manual', lastFetchedAt: now - 86_400_000, now }),
    ).toBe(false)
  })
})

describe('cache keys and dedupe (DSG-502 rules 3, 6)', () => {
  it('normalises filter order so the same question has one key', () => {
    const a = requestKey({
      bindingId: 'db',
      kind: 'database',
      userId: 'u1',
      filters: { b: 1, a: 2 },
    })
    const b = requestKey({
      bindingId: 'db',
      kind: 'database',
      userId: 'u1',
      filters: { a: 2, b: 1 },
    })
    expect(a).toBe(b)
  })

  it('separates users and bindings', () => {
    const base = { bindingId: 'db', kind: 'database', filters: { a: 1 } }
    expect(requestKey({ ...base, userId: 'u1' })).not.toBe(requestKey({ ...base, userId: 'u2' }))
    expect(requestKey({ ...base, userId: 'u1' })).not.toBe(
      requestKey({ ...base, bindingId: 'db2', userId: 'u1' }),
    )
  })

  it('collapses identical requests into one per tick and keeps the first', () => {
    const requests = [
      { bindingId: 'db', kind: 'database', userId: 'u1', filters: { a: 1 }, widget: 'first' },
      { bindingId: 'db', kind: 'database', userId: 'u1', filters: { a: 1 }, widget: 'second' },
      { bindingId: 'db2', kind: 'database', userId: 'u1', filters: { a: 1 }, widget: 'third' },
    ]
    expect(dedupeRequests(requests).map((request) => request.widget)).toEqual(['first', 'third'])
  })

  it('clears the cache when the user changes or signs out', () => {
    expect(clearsOnSignOut('sign_out')).toBe(true)
    expect(clearsOnSignOut('user_switch')).toBe(true)
    expect(clearsOnSignOut('sign_in')).toBe(false)
  })
})

describe('a failed refresh (DSG-502 rule 5)', () => {
  it('keeps the last good data instead of blanking the widget', () => {
    expect(keepOnFailure([1, 2], null)).toEqual([1, 2])
    expect(keepOnFailure([1, 2], [3])).toEqual([3])
    expect(keepOnFailure(null, null)).toBeNull()
  })
})
