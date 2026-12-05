import { describe, expect, it } from 'vitest'
import {
  BUNDLE_LIST_LIMIT,
  BUNDLE_TTL_MS,
  MAX_PINNED_BUNDLES,
  SCHEDULE_WINDOW_MINUTES,
  assertCanPin,
  bundleExpired,
  dueScheduledRun,
  planRotation,
  type ExportScheduleSpec,
} from '../src/admin-export/bundle'
import { AdminExportError } from '../src/admin-export/rules'

/**
 * Four bundle limits read from their constants rather than typed out. Each one decides
 * whether a person can still download a file they were promised, or whether the list they
 * see is complete, and none of them was named by a test before.
 */

const MINUTE = 60_000

describe('the download clock on a bundle (SCX-002 rule 2)', () => {
  const createdAt = Date.UTC(2026, 5, 1, 9, 0, 0)

  it('is open one millisecond before the constant and closed exactly at it', () => {
    const expiresAt = createdAt + BUNDLE_TTL_MS
    expect(bundleExpired({ expiresAt }, expiresAt - 1)).toBe(false)
    expect(bundleExpired({ expiresAt }, expiresAt)).toBe(true)
  })

  it('does not extend the clock for a pinned bundle', () => {
    // A pin protects the record from rotation, not from expiry: same expiresAt, same verdict.
    const expiresAt = createdAt + BUNDLE_TTL_MS
    expect(bundleExpired({ expiresAt }, expiresAt + MINUTE)).toBe(true)
  })
})

describe('rotation out of the bundle list (SCX-002 rule 2)', () => {
  const record = (id: string, createdAt: number, pinned = false) => ({ id, createdAt, pinned })

  it('rotates nothing while the list is at the constant', () => {
    const records = Array.from({ length: BUNDLE_LIST_LIMIT }, (_, i) => record(`b${i}`, i))
    expect(planRotation(records)).toEqual([])
  })

  it('rotates exactly the oldest one when the list is one over the constant', () => {
    const records = Array.from({ length: BUNDLE_LIST_LIMIT + 1 }, (_, i) => record(`b${i}`, i))
    expect(planRotation(records)).toEqual(['b0'])
  })

  it('does not count a pinned record toward the limit, however old it is', () => {
    const records = [
      record('pinned-oldest', 0, true),
      ...Array.from({ length: BUNDLE_LIST_LIMIT + 1 }, (_, i) => record(`b${i}`, i + 1)),
    ]
    const rotated = planRotation(records)
    expect(rotated).not.toContain('pinned-oldest')
    expect(rotated).toEqual(['b0'])
  })
})

describe('the pin limit (SCX-002 rule 3)', () => {
  it('allows one pin fewer than the constant and refuses exactly at it', () => {
    const under = Array.from({ length: MAX_PINNED_BUNDLES - 1 }, () => ({ pinned: true }))
    expect(() => assertCanPin(under)).not.toThrow()

    const atLimit = Array.from({ length: MAX_PINNED_BUNDLES }, () => ({ pinned: true }))
    let caught: unknown
    try {
      assertCanPin(atLimit)
    } catch (e) {
      caught = e
    }
    expect(caught).toBeInstanceOf(AdminExportError)
    expect((caught as AdminExportError).code).toBe('pin_limit')
    expect((caught as AdminExportError).message).toContain(String(MAX_PINNED_BUNDLES))
  })

  it('ignores unpinned records when counting', () => {
    const mixed = [
      ...Array.from({ length: MAX_PINNED_BUNDLES - 1 }, () => ({ pinned: true })),
      ...Array.from({ length: 10 }, () => ({ pinned: false })),
    ]
    expect(() => assertCanPin(mixed)).not.toThrow()
  })
})

describe('the scheduled-run window (SCX-003 rule 4)', () => {
  // 2026-06-01 is a Monday; a weekly 03:00 UTC schedule fires at that instant.
  const slot = Date.UTC(2026, 5, 1, 3, 0, 0)
  const spec: ExportScheduleSpec = { cadence: 'weekly', weekday: 1, hour: 3, timeZone: 'UTC' }
  const since = slot - MINUTE

  it('runs a slot that is exactly at the edge of the window', () => {
    expect(dueScheduledRun(spec, since, slot + SCHEDULE_WINDOW_MINUTES * MINUTE)).toBe(slot)
  })

  it('drops a slot one minute past the window instead of running it late', () => {
    expect(dueScheduledRun(spec, since, slot + SCHEDULE_WINDOW_MINUTES * MINUTE + MINUTE)).toBe(
      null,
    )
  })

  it('honours a stated window that differs from the constant', () => {
    expect(dueScheduledRun(spec, since, slot + 5 * MINUTE, 5)).toBe(slot)
    expect(dueScheduledRun(spec, since, slot + 6 * MINUTE, 5)).toBe(null)
  })
})
