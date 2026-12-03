/**
 * A scheduled opening moment (SOP-001, SOP-002, spec 14.50).
 *
 * The cases that matter: the phase is decided by one function the page and the
 * submit path share, the moment keeps its zone, a clock time that does not
 * exist is refused rather than moved, and opening stays independent of closing.
 */
import { describe, expect, it } from 'vitest'
import { defaultFormSettings, FormError } from '../src/forms/model'
import {
  assertTimeZone,
  assertWindowOrder,
  formatOpeningMoment,
  formPhase,
  openingInstantFrom,
  parseWallClock,
  resolveOpeningInstant,
  timeToOpening,
  wallClockValue,
} from '../src/forms/schedule'

const settings = defaultFormSettings('Africa/Cairo')
const published = { state: 'published' as const, closedReason: null, settings }

describe('the opening phase (SOP-001 rules 2 and 4)', () => {
  it('is scheduled before the moment and open after it', () => {
    const form = {
      ...published,
      opensAt: '2026-12-05T07:00:00.000Z',
      closesAt: null,
      maxResponses: null,
    }
    const before = formPhase(form, 0, '2026-12-05T06:59:00.000Z')
    expect(before.phase).toBe('scheduled')
    expect(before.opensInMs).toBe(60_000)
    expect(before.reason).toBeNull()
    // At the moment itself the form is open: the promise is "from", not "after".
    expect(formPhase(form, 0, '2026-12-05T07:00:00.000Z').phase).toBe('open')
    expect(formPhase(form, 0, '2026-12-06T00:00:00.000Z').phase).toBe('open')
  })

  it('stays independent of the closing rules', () => {
    // Both set: the opening wins until it passes, then the closing rules do.
    const both = {
      ...published,
      opensAt: '2026-12-05T07:00:00.000Z',
      closesAt: '2026-12-06T07:00:00.000Z',
      maxResponses: null,
    }
    expect(formPhase(both, 0, '2026-12-05T06:00:00.000Z').phase).toBe('scheduled')
    expect(formPhase(both, 0, '2026-12-05T08:00:00.000Z').phase).toBe('open')
    const after = formPhase(both, 0, '2026-12-07T08:00:00.000Z')
    expect(after.phase).toBe('closed')
    expect(after.reason).toBe('date')
    // A closing rule with no opening moment behaves exactly as before.
    const closingOnly = {
      ...published,
      opensAt: null,
      closesAt: '2026-12-06T07:00:00.000Z',
      maxResponses: null,
    }
    expect(formPhase(closingOnly, 0, '2026-12-05T08:00:00.000Z').phase).toBe('open')
  })

  it('keeps the count rule and the switch, and never opens a draft', () => {
    const capped = {
      ...published,
      opensAt: null,
      closesAt: null,
      maxResponses: 2,
    }
    expect(formPhase(capped, 1, '2026-12-05T08:00:00.000Z').phase).toBe('open')
    const full = formPhase(capped, 2, '2026-12-05T08:00:00.000Z')
    expect(full.phase).toBe('closed')
    expect(full.reason).toBe('count')
    const closed = formPhase(
      { ...capped, state: 'closed', closedReason: 'switch' },
      0,
      '2026-12-05T08:00:00.000Z',
    )
    expect(closed.phase).toBe('closed')
    expect(closed.reason).toBe('switch')
    // A draft is never open, whatever the moments say.
    expect(
      formPhase(
        { ...capped, state: 'draft', opensAt: '2026-12-01T00:00:00.000Z' },
        0,
        '2026-12-05T08:00:00.000Z',
      ).phase,
    ).toBe('closed')
  })
})

describe('resolving the moment in its zone (SOP-001 rule 1)', () => {
  it('turns an owner clock reading into the right instant', () => {
    // Cairo is UTC+2 in December.
    expect(openingInstantFrom('2026-12-05T09:00', 'Africa/Cairo', '2026-12-01T00:00:00.000Z')).toBe(
      '2026-12-05T07:00:00.000Z',
    )
    expect(
      openingInstantFrom('2026-12-05T09:00', 'America/New_York', '2026-12-01T00:00:00.000Z'),
    ).toBe('2026-12-05T14:00:00.000Z')
  })

  it('reads the moment back in the zone it was set in', () => {
    const instant = openingInstantFrom(
      '2026-12-05T09:00',
      'Africa/Cairo',
      '2026-12-01T00:00:00.000Z',
    )
    expect(wallClockValue(instant, 'Africa/Cairo')).toBe('2026-12-05T09:00')
    // The same instant is a different wall clock elsewhere, which is why the
    // zone is stored rather than guessed.
    expect(wallClockValue(instant, 'America/New_York')).toBe('2026-12-05T02:00')
  })

  it('refuses a clock time the zone skips instead of moving it', () => {
    // 2026-03-08 02:30 does not exist in New York: the clock jumps 02:00 to 03:00.
    expect(() =>
      resolveOpeningInstant(parseWallClock('2026-03-08T02:30'), 'America/New_York'),
    ).toThrow(/does not exist/)
    // 01:30 happens twice on 2026-11-01; the earlier instant is the one meant.
    expect(resolveOpeningInstant(parseWallClock('2026-11-01T01:30'), 'America/New_York')).toBe(
      '2026-11-01T05:30:00.000Z',
    )
  })

  it('refuses a past moment, a far one, a made-up zone and a made-up date', () => {
    const now = '2026-12-05T00:00:00.000Z'
    expect(() => openingInstantFrom('2026-12-04T09:00', 'Africa/Cairo', now)).toThrow(FormError)
    expect(() => openingInstantFrom('2028-12-04T09:00', 'Africa/Cairo', now)).toThrow(/year away/)
    expect(() => openingInstantFrom('2026-12-09T09:00', 'Mars/Olympus', now)).toThrow(/time zone/)
    expect(() => openingInstantFrom('2026-02-31T09:00', 'Africa/Cairo', now)).toThrow(/date/)
    expect(() => assertTimeZone('')).toThrow(FormError)
    expect(assertTimeZone(' Africa/Cairo ')).toBe('Africa/Cairo')
  })

  it('refuses a window that can never open', () => {
    expect(() => assertWindowOrder('2026-12-05T07:00:00.000Z', '2026-12-04T07:00:00.000Z')).toThrow(
      /after the opening/,
    )
    expect(() => assertWindowOrder('2026-12-05T07:00:00.000Z', null)).not.toThrow()
    expect(() =>
      assertWindowOrder('2026-12-05T07:00:00.000Z', '2026-12-06T07:00:00.000Z'),
    ).not.toThrow()
  })
})

describe('the words around the moment', () => {
  it('states the moment with its zone in both languages', () => {
    const instant = '2026-12-05T07:00:00.000Z'
    const en = formatOpeningMoment(instant, 'Africa/Cairo', 'en')
    expect(en).toContain('2026')
    expect(en).toMatch(/GMT\+2|EET/)
    const ar = formatOpeningMoment(instant, 'Africa/Cairo', 'ar')
    expect(ar.length).toBeGreaterThan(0)
    expect(ar).not.toBe(en)
  })

  it('counts down in the coarsest honest unit, rounded up', () => {
    expect(timeToOpening(30_000)).toEqual({ unit: 'minutes', value: 1 })
    expect(timeToOpening(3 * 60 * 60 * 1000)).toEqual({ unit: 'hours', value: 3 })
    expect(timeToOpening(50 * 60 * 60 * 1000)).toEqual({ unit: 'days', value: 3 })
  })
})
