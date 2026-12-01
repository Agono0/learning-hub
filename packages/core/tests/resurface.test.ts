/**
 * Note resurfacing picks (spec 05.42 KNW-550): a 30 day pool, 3 a day by default, a 14 day gap,
 * zero turning the feature off, and picks that do not change while the day lasts.
 */
import { describe, expect, it } from 'vitest'
import {
  RESURFACE_DAILY_DEFAULT,
  RESURFACE_DAILY_MAX,
  RESURFACE_GAP_DAYS,
  RESURFACE_STALE_DAYS,
  isResurfaceEligible,
  pickResurface,
  resurfaceCount,
  resurfaceDayKey,
  shownRecently,
  type ResurfaceCandidate,
} from '../src/knowledge/resurface'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.UTC(2026, 11, 1, 9, 0, 0)

function candidate(id: string, over: Partial<ResurfaceCandidate> = {}): ResurfaceCandidate {
  return {
    id,
    title: `Note ${id}`,
    lastOpenedAt: NOW - 60 * DAY,
    incomingLinks: 0,
    linkedFromRecent: false,
    archived: false,
    trashed: false,
    excluded: false,
    ...over,
  }
}

describe('pool', () => {
  it('takes notes not opened in 30 days and leaves younger ones alone', () => {
    expect(isResurfaceEligible(candidate('a', { lastOpenedAt: NOW - 30 * DAY }), NOW)).toBe(true)
    expect(isResurfaceEligible(candidate('a', { lastOpenedAt: NOW - 29 * DAY }), NOW)).toBe(false)
    expect(isResurfaceEligible(candidate('a', { lastOpenedAt: null }), NOW)).toBe(true)
  })

  it('never picks an archived, trashed or excluded note', () => {
    for (const flag of ['archived', 'trashed', 'excluded'] as const)
      expect(isResurfaceEligible(candidate('a', { [flag]: true }), NOW)).toBe(false)
  })
})

describe('picks', () => {
  it('returns 3 by default and honors a count between 0 and 10', () => {
    const pool = Array.from({ length: 12 }, (_, i) => candidate(`n${i}`))
    expect(pickResurface({ candidates: pool, now: NOW })).toHaveLength(RESURFACE_DAILY_DEFAULT)
    expect(pickResurface({ candidates: pool, now: NOW, count: 10 })).toHaveLength(
      RESURFACE_DAILY_MAX,
    )
    expect(pickResurface({ candidates: pool, now: NOW, count: 0 })).toEqual([])
  })

  it('favors a note a recent note links to, then more links, then the oldest', () => {
    const picks = pickResurface({
      candidates: [
        candidate('plain'),
        candidate('linked', { incomingLinks: 5 }),
        candidate('recent', { linkedFromRecent: true, incomingLinks: 1 }),
        candidate('oldest', { lastOpenedAt: NOW - 400 * DAY }),
      ],
      now: NOW,
      count: 4,
    })
    expect(picks.map((p) => p.id)).toEqual(['recent', 'linked', 'oldest', 'plain'])
    expect(picks.map((p) => p.reason)).toEqual(['recent-link', 'many-links', 'oldest', 'oldest'])
  })

  it('skips a note shown inside the 14 day gap and shows it again after', () => {
    const pool = [candidate('a'), candidate('b')]
    const history = [{ noteId: 'a', shownAt: NOW - 13 * DAY }]
    expect(pickResurface({ candidates: pool, now: NOW, history }).map((p) => p.id)).toEqual(['b'])
    const later = NOW + 2 * DAY
    expect(
      pickResurface({ candidates: pool, now: later, history })
        .map((p) => p.id)
        .sort(),
    ).toEqual(['a', 'b'])
    expect(RESURFACE_GAP_DAYS).toBe(14)
  })

  it('is fixed for the day: the same candidates give the same list', () => {
    const pool = Array.from({ length: 6 }, (_, i) => candidate(`n${i}`, { incomingLinks: i }))
    const first = pickResurface({ candidates: pool, now: NOW })
    const again = pickResurface({ candidates: [...pool].reverse(), now: NOW })
    expect(again).toEqual(first)
  })

  it('drops an empty pool to an empty list', () => {
    expect(pickResurface({ candidates: [], now: NOW })).toEqual([])
  })
})

describe('helpers', () => {
  it('clamps the count and defaults a missing one', () => {
    expect(resurfaceCount(undefined)).toBe(RESURFACE_DAILY_DEFAULT)
    expect(resurfaceCount(-3)).toBe(0)
    expect(resurfaceCount(99)).toBe(RESURFACE_DAILY_MAX)
    expect(resurfaceCount(2.7)).toBe(2)
  })

  it('keys the day in the person calendar', () => {
    expect(resurfaceDayKey(NOW, 'UTC')).toBe('2026-12-01')
    expect(resurfaceDayKey(NOW, 'Africa/Cairo')).toBe('2026-12-01')
    expect(resurfaceDayKey(NOW, 'Not/AZone')).toBe('2026-12-01')
    expect(RESURFACE_STALE_DAYS).toBe(30)
  })

  it('reads the gap from the history', () => {
    const history = [{ noteId: 'a', shownAt: NOW - 2 * DAY }]
    expect(shownRecently('a', history, NOW)).toBe(true)
    expect(shownRecently('b', history, NOW)).toBe(false)
  })
})
