/**
 * The planner day store (spec 08.05, AMB-501/504/506), run as plain node tests.
 *
 * These cover the parts that decide what a learner sees when storage is empty, half-written or
 * blocked: which focus sessions count toward the curve, what the guard falls back to, and which
 * stored windows survive a bad shape. `window.localStorage` is faked here so the same code path the
 * browser takes is the one under test.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  clearStoredFit,
  hydratePlannerDay,
  ENERGY_ENABLED_KEY,
  ENERGY_FIT_KEY,
  GUARD_PREFS_KEY,
  WINDOWS_KEY,
  ratingsFromSessions,
  readEnergyEnabled,
  readGuardPrefs,
  readStoredFit,
  readWindows,
  writeEnergyEnabled,
  writeGuardPrefs,
  writeStoredFit,
  writeWindows,
} from '@/lib/planner-day'

class FakeStorage {
  private map = new Map<string, string>()
  failWrites = false
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('QuotaExceededError')
    this.map.set(key, value)
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
  keys(): string[] {
    return [...this.map.keys()]
  }
}

let storage: FakeStorage

beforeEach(() => {
  storage = new FakeStorage()
  ;(globalThis as unknown as { window: unknown }).window = { localStorage: storage }
})

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

describe('energy ratings from focus sessions', () => {
  it('keeps only sessions rated 1 to 5, at their local start hour', () => {
    const ratings = ratingsFromSessions([
      { startedAt: '2026-05-04T09:15:00', rating: 4 },
      { startedAt: '2026-05-04T21:40:00', rating: 2 },
      { startedAt: '2026-05-05T08:00:00', rating: null },
      { startedAt: '2026-05-05T08:30:00', rating: 0 },
      { startedAt: '2026-05-05T09:30:00', rating: 6 },
      { startedAt: '2026-05-05T10:30:00' },
    ])
    expect(ratings).toEqual([
      { hour: 9, rating: 4 },
      { hour: 21, rating: 2 },
    ])
  })

  it('drops a session whose timestamp does not parse instead of counting it at hour 0', () => {
    const ratings = ratingsFromSessions([
      { startedAt: 'not-a-date', rating: 5 },
      { startedAt: '2026-05-04T07:00:00', rating: 3 },
    ])
    expect(ratings).toEqual([{ hour: 7, rating: 3 }])
  })

  it('is empty for a learner with no rated sessions, which is the curve empty state', () => {
    expect(ratingsFromSessions([])).toEqual([])
    expect(ratingsFromSessions([{ startedAt: '2026-05-04T09:00:00', rating: null }])).toEqual([])
  })
})

describe('energy toggle', () => {
  it('is on unless the learner turned it off', () => {
    expect(readEnergyEnabled()).toBe(true)
    writeEnergyEnabled(false)
    expect(readEnergyEnabled()).toBe(false)
    writeEnergyEnabled(true)
    expect(readEnergyEnabled()).toBe(true)
  })

  it('treats a half-written value as absent rather than off', () => {
    storage.setItem(ENERGY_ENABLED_KEY, '{"enabled":')
    expect(readEnergyEnabled()).toBe(true)
  })
})

describe('night guard preferences', () => {
  it('starts on with the spec stop time', () => {
    expect(readGuardPrefs()).toEqual({ stopTime: '23:30', enabled: true })
  })

  it('round-trips a chosen stop time and keeps a stored off switch', () => {
    writeGuardPrefs({ stopTime: '22:45', enabled: false })
    expect(readGuardPrefs()).toEqual({ stopTime: '22:45', enabled: false })
  })

  it('fills a bad field from the default and keeps the rest', () => {
    storage.setItem(GUARD_PREFS_KEY, JSON.stringify({ stopTime: 2230, enabled: false }))
    expect(readGuardPrefs()).toEqual({ stopTime: '23:30', enabled: false })
  })

  it('falls back to the default on unparseable JSON', () => {
    storage.setItem(GUARD_PREFS_KEY, 'not json')
    expect(readGuardPrefs()).toEqual({ stopTime: '23:30', enabled: true })
  })
})

describe('exam windows', () => {
  it('round-trips the windows the learner saved', () => {
    const windows = [
      { id: 'w1', name: 'Finals', from: '2026-06-01', to: '2026-06-12' },
      { id: 'w2', name: 'Midterms', from: '2026-04-10', to: '2026-04-16' },
    ]
    writeWindows(windows)
    expect(readWindows()).toEqual(windows)
  })

  it('keeps only entries shaped like a window', () => {
    storage.setItem(
      WINDOWS_KEY,
      JSON.stringify([
        { id: 'w1', name: 'Finals', from: '2026-06-01', to: '2026-06-12' },
        { id: 'w2', name: 'No dates' },
        { name: 'No id', from: '2026-06-01', to: '2026-06-12' },
        null,
      ]),
    )
    expect(readWindows()).toEqual([
      { id: 'w1', name: 'Finals', from: '2026-06-01', to: '2026-06-12' },
    ])
  })

  it('is empty when the stored value is not a list', () => {
    storage.setItem(WINDOWS_KEY, JSON.stringify({ id: 'w1' }))
    expect(readWindows()).toEqual([])
  })
})

describe('stored curve fit', () => {
  const fit = {
    points: Array.from({ length: 24 }, (_, hour) => ({ hour, value: 0.5 })),
    sessions: 12,
    isDefault: false,
  }

  it('round-trips a fit with its session count', () => {
    writeStoredFit(fit)
    expect(readStoredFit()).toEqual(fit)
  })

  it('ignores a fit that does not cover 24 hours', () => {
    storage.setItem(
      ENERGY_FIT_KEY,
      JSON.stringify({ points: fit.points.slice(0, 23), sessions: 12, isDefault: false }),
    )
    expect(readStoredFit()).toBeNull()
  })

  it('clears back to the default curve', () => {
    writeStoredFit(fit)
    clearStoredFit()
    expect(readStoredFit()).toBeNull()
    expect(storage.getItem(ENERGY_FIT_KEY)).toBeNull()
  })
})

describe('blocked storage', () => {
  it('keeps the session working when storage refuses a write', () => {
    storage.failWrites = true
    expect(() => writeGuardPrefs({ stopTime: '22:00', enabled: true })).not.toThrow()
    expect(() => writeWindows([])).not.toThrow()
    expect(readGuardPrefs()).toEqual({ stopTime: '23:30', enabled: true })
  })

  it('reads nothing outside a browser', () => {
    delete (globalThis as unknown as { window?: unknown }).window
    expect(readEnergyEnabled()).toBe(true)
    expect(readWindows()).toEqual([])
    expect(readStoredFit()).toBeNull()
  })
})

/**
 * The mount hydrate pulls the server row over the local copy, and the route now returns the row's
 * `updatedAt`. Before this the pull was unconditional, so an edit whose PUT had failed while offline
 * was replaced by the older row the next mount fetched, and the edit was gone with no error.
 */
describe('hydrating the server copy', () => {
  function withServer(entries: { key: string; value: unknown; updatedAt?: string }[]): void {
    ;(globalThis as unknown as { fetch: unknown }).fetch = async () => ({
      ok: true,
      json: async () => ({ entries }),
    })
  }

  afterEach(() => {
    delete (globalThis as unknown as { fetch?: unknown }).fetch
  })

  it('takes the server copy when the row is newer than the local write', async () => {
    writeGuardPrefs({ stopTime: '22:00', enabled: true })
    withServer([
      {
        key: 'guard',
        value: { stopTime: '21:00', enabled: false },
        updatedAt: new Date(Date.now() + 60_000).toISOString(),
      },
    ])
    await hydratePlannerDay()
    expect(readGuardPrefs()).toEqual({ stopTime: '21:00', enabled: false })
  })

  it('keeps a local edit whose write never landed, because the row is older', async () => {
    writeGuardPrefs({ stopTime: '22:00', enabled: true })
    withServer([
      {
        key: 'guard',
        value: { stopTime: '19:00', enabled: true },
        updatedAt: new Date(Date.now() - 60_000).toISOString(),
      },
    ])
    await hydratePlannerDay()
    expect(readGuardPrefs().stopTime).toBe('22:00')
  })

  it('keeps a cleared fit when the server still holds the old one', async () => {
    writeStoredFit({ points: emptyCurvePoints(), sessions: 9, isDefault: false })
    clearStoredFit()
    withServer([
      {
        key: 'energyFit',
        value: { points: emptyCurvePoints(), sessions: 9, isDefault: false },
        updatedAt: new Date(Date.now() - 60_000).toISOString(),
      },
    ])
    await hydratePlannerDay()
    expect(readStoredFit()).toBeNull()
  })

  it('lands on a device that has nothing local yet', async () => {
    withServer([
      {
        key: 'windows',
        value: [{ id: 'w1', name: 'Morning', from: '06:00', to: '09:00' }],
        updatedAt: '2026-05-04T08:00:00.000Z',
      },
    ])
    await hydratePlannerDay()
    expect(readWindows().map((w) => w.id)).toEqual(['w1'])
  })

  it('stands on the local copy when the row carries no readable updatedAt', async () => {
    writeGuardPrefs({ stopTime: '22:00', enabled: true })
    withServer([{ key: 'guard', value: { stopTime: '18:00', enabled: true } }])
    await hydratePlannerDay()
    expect(readGuardPrefs().stopTime).toBe('22:00')
  })
})

function emptyCurvePoints() {
  return Array.from({ length: 24 }, (_, hour) => ({ hour, value: 3 }))
}
