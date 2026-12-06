import { describe, expect, it } from 'vitest'
import {
  BACKOFF_BASE_MS,
  BACKOFF_MAX_MS,
  CHECK_INTERVAL_MS,
  EMPTY_CHECK_STATE,
  STALE_AFTER_MS,
  backoffDelayMs,
  isStale,
  markStaleNotified,
  nextCheckAt,
  recordCheck,
  shouldCheck,
  staleNoticeDue,
  updateBannerState,
} from '../src/template-package/update-check'

const HOUR = 60 * 60 * 1000
const now = 1_800_000_000_000

describe('shouldCheck (VTB-521 rules 1 to 4)', () => {
  it('checks on the first page open', () => {
    expect(shouldCheck(EMPTY_CHECK_STATE, 'page-open', { now })).toEqual({
      check: true,
      conditional: true,
      reason: 'first-check',
    })
  })

  it('refuses a second automatic check inside six hours and says when the next one is due', () => {
    const state = recordCheck(EMPTY_CHECK_STATE, { status: 'unchanged' }, now)
    const decision = shouldCheck(state, 'page-open', { now: now + HOUR })
    expect(decision.check).toBe(false)
    expect(decision).toMatchObject({ reason: 'too-soon', retryAt: now + CHECK_INTERVAL_MS })
  })

  it('checks again once the interval has passed', () => {
    const state = recordCheck(EMPTY_CHECK_STATE, { status: 'unchanged' }, now)
    expect(shouldCheck(state, 'app-start', { now: now + CHECK_INTERVAL_MS }).check).toBe(true)
  })

  it('always honours a manual check inside the interval', () => {
    const state = recordCheck(EMPTY_CHECK_STATE, { status: 'unchanged' }, now)
    expect(shouldCheck(state, 'manual', { now: now + 1000 })).toMatchObject({
      check: true,
      reason: 'manual',
    })
  })

  it('skips the automatic check on a metered link when the learner is saving data, but not a manual one', () => {
    const state = recordCheck(
      EMPTY_CHECK_STATE,
      { status: 'unchanged' },
      now - CHECK_INTERVAL_MS * 2,
    )
    expect(shouldCheck(state, 'page-open', { now, metered: true, saveData: true })).toEqual({
      check: false,
      reason: 'save-data',
    })
    expect(shouldCheck(state, 'manual', { now, metered: true, saveData: true }).check).toBe(true)
  })

  it('still checks on a metered link when saving data is off', () => {
    const state = recordCheck(
      EMPTY_CHECK_STATE,
      { status: 'unchanged' },
      now - CHECK_INTERVAL_MS * 2,
    )
    expect(shouldCheck(state, 'page-open', { now, metered: true }).check).toBe(true)
  })

  it('does nothing while offline, even by hand', () => {
    expect(shouldCheck(EMPTY_CHECK_STATE, 'manual', { now, offline: true })).toEqual({
      check: false,
      reason: 'offline',
    })
  })

  it('refuses a background check in the first wave', () => {
    expect(shouldCheck(EMPTY_CHECK_STATE, 'background', { now })).toEqual({
      check: false,
      reason: 'background-not-supported',
    })
  })
})

describe('backoff (VTB-521 rule 5)', () => {
  it('waits longer after each failure and never past the cap', () => {
    expect(backoffDelayMs(1)).toBe(BACKOFF_BASE_MS)
    expect(backoffDelayMs(2)).toBe(BACKOFF_BASE_MS * 2)
    expect(backoffDelayMs(3)).toBe(BACKOFF_BASE_MS * 4)
    expect(backoffDelayMs(50)).toBe(BACKOFF_MAX_MS)
  })

  it('holds an automatic check until the retry is due, and reports backoff rather than too-soon', () => {
    const state = recordCheck(EMPTY_CHECK_STATE, { status: 'failed' }, now)
    const early = shouldCheck(state, 'page-open', { now: now + 60_000 })
    expect(early).toMatchObject({ check: false, reason: 'backoff' })
    const later = shouldCheck(state, 'page-open', { now: now + BACKOFF_BASE_MS })
    expect(later).toMatchObject({ check: true, reason: 'retry-due' })
  })

  it('a 304 counts as an answer and clears the failure count', () => {
    const failed = recordCheck(EMPTY_CHECK_STATE, { status: 'failed' }, now)
    const answered = recordCheck(failed, { status: 'unchanged' }, now + 1000)
    expect(answered.failureCount).toBe(0)
    expect(answered.lastResult).toBe('unchanged')
    expect(answered.lastSuccessAt).toBe(now + 1000)
    expect(nextCheckAt(answered)).toBe(now + 1000 + CHECK_INTERVAL_MS)
  })
})

describe('staleness (VTB-521 rule 6)', () => {
  it('marks a host stale after thirty days without an answer, not after thirty days without a check', () => {
    const state = recordCheck(EMPTY_CHECK_STATE, { status: 'failed' }, now)
    expect(isStale(state, now + STALE_AFTER_MS - 1)).toBe(false)
    expect(isStale(state, now + STALE_AFTER_MS)).toBe(true)
  })

  it('tells the learner once', () => {
    const state = recordCheck(EMPTY_CHECK_STATE, { status: 'failed' }, now)
    const staleAt = now + STALE_AFTER_MS
    expect(staleNoticeDue(state, staleAt)).toBe(true)
    const told = markStaleNotified(state, staleAt)
    expect(staleNoticeDue(told, staleAt + HOUR)).toBe(false)
  })

  it('never calls a template stale before it was ever checked', () => {
    expect(isStale(EMPTY_CHECK_STATE, now + STALE_AFTER_MS * 2)).toBe(false)
  })
})

describe('updateBannerState (VTB-520 rules 4, 5 and 6)', () => {
  const pending = {
    version: '1.2.0',
    level: 'minor' as const,
    note: 'Fixes things.',
    touchesLearnerData: false,
  }

  it('shows the version, level and note of a pending update', () => {
    const banner = updateBannerState({ pending })
    expect(banner).toMatchObject({
      state: 'available',
      version: '1.2.0',
      level: 'minor',
      note: 'Fixes things.',
    })
  })

  it('needs a tap for every update unless small updates are automatic', () => {
    expect(updateBannerState({ pending }).requiresTap).toBe(true)
    expect(updateBannerState({ pending, autoApplySmall: true }).requiresTap).toBe(false)
  })

  it('always needs a tap for a major update, whatever the setting says', () => {
    const banner = updateBannerState({
      pending: { ...pending, level: 'major' },
      autoApplySmall: true,
    })
    expect(banner.requiresTap).toBe(true)
  })

  it('defers the update while the template is open and in use', () => {
    expect(updateBannerState({ pending, templateOpen: true }).deferredWhileOpen).toBe(true)
  })

  it('reports paused, stale, checking and none as their own states', () => {
    expect(updateBannerState({ pending, paused: true }).state).toBe('paused')
    expect(updateBannerState({ stale: true }).state).toBe('stale')
    expect(updateBannerState({ pending, checking: true }).state).toBe('checking')
    expect(updateBannerState({}).state).toBe('none')
  })
})
