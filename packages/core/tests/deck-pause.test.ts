/**
 * Pausing a deck until a date (spec 10.35, CFD-001 to CFD-003): the date is required and real, the
 * deck is out of the queue until the day it comes back, and ending early discards the rest.
 */
import { describe, expect, it } from 'vitest'
import {
  PAUSE_MAX_DAYS,
  isPausedOn,
  parsePauseDate,
  pauseDays,
  planPause,
  planUnpause,
} from '../src/decks/pause'

const TODAY = '2026-12-01'

describe('the day a pause ends', () => {
  it('is a real calendar date or nothing', () => {
    expect(parsePauseDate('2026-12-12')).toBe('2026-12-12')
    expect(parsePauseDate('2026-02-31')).toBeNull()
    expect(parsePauseDate('12/12/2026')).toBeNull()
    expect(parsePauseDate('20261212')).toBeNull()
    expect(parsePauseDate(null)).toBeNull()
    expect(parsePauseDate(42)).toBeNull()
  })

  it('is the day the deck comes back, not the last paused day', () => {
    expect(isPausedOn('2026-12-02', TODAY)).toBe(true)
    expect(isPausedOn('2026-12-01', TODAY)).toBe(false)
    expect(isPausedOn(null, TODAY)).toBe(false)
    expect(isPausedOn('not-a-date', TODAY)).toBe(false)
  })

  it('counts the days it covers', () => {
    expect(pauseDays('2026-12-04', TODAY)).toBe(3)
    expect(pauseDays(TODAY, TODAY)).toBe(0)
    expect(pauseDays('2026-11-30', TODAY)).toBe(0)
  })
})

describe('taking a pause', () => {
  it('needs a date, because an open-ended break is a suspend', () => {
    expect(planPause({ pausedUntil: '', today: TODAY })).toEqual({
      ok: false,
      refusal: 'date_required',
    })
    expect(planPause({ pausedUntil: null, today: TODAY })).toEqual({
      ok: false,
      refusal: 'date_required',
    })
  })

  it('refuses a date that is not one, and a day already gone', () => {
    expect(planPause({ pausedUntil: '2026-02-31', today: TODAY })).toEqual({
      ok: false,
      refusal: 'date_invalid',
    })
    expect(planPause({ pausedUntil: TODAY, today: TODAY })).toEqual({
      ok: false,
      refusal: 'date_already_past',
    })
    expect(planPause({ pausedUntil: '2026-11-01', today: TODAY })).toEqual({
      ok: false,
      refusal: 'date_already_past',
    })
  })

  it('refuses a span nobody would mean', () => {
    const far = '2028-12-01'
    expect(planPause({ pausedUntil: far, today: TODAY })).toEqual({
      ok: false,
      refusal: 'date_too_far',
    })
  })

  it('accepts a plain two-week break and states its length', () => {
    const plan = planPause({ pausedUntil: '2026-12-15', today: TODAY })
    expect(plan).toEqual({ ok: true, pausedUntil: '2026-12-15', days: 14 })
    expect(plan.ok && plan.days).toBeLessThanOrEqual(PAUSE_MAX_DAYS)
  })

  it('takes a new date over the old one', () => {
    const changed = planPause({ pausedUntil: '2026-12-20', today: '2026-12-05' })
    expect(changed.ok && changed.days).toBe(15)
  })
})

describe('ending a pause early', () => {
  it('puts the deck back today and says the rest was discarded', () => {
    expect(planUnpause({ pausedUntil: '2026-12-20', today: TODAY })).toEqual({
      wasPaused: true,
      backOn: TODAY,
    })
  })

  it('is a no-op on a deck that was not paused', () => {
    expect(planUnpause({ pausedUntil: null, today: TODAY })).toEqual({
      wasPaused: false,
      backOn: TODAY,
    })
  })
})
