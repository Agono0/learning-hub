import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DECK_OPTIONS,
  addDays,
  adjustScheduledInterval,
  applyEasyDays,
  capStateLine,
  clampInterval,
  countCapTension,
  dayDiff,
  mergeDeckOptions,
  newCardsAllowed,
  newQueuePreview,
  pickNewCards,
  planReviewCap,
  siblingEligible,
  slackDays,
  toggleEasyWeekday,
  weekdayDisplayOrder,
  weekdayOf,
  type NoteSiblingState,
  type UnseenCard,
} from '../src/deck-options/index'

// 2026-11-30 is a Monday.
const MON = '2026-11-30'

describe('option validation', () => {
  it('defaults change nothing', () => {
    expect(DEFAULT_DECK_OPTIONS.maxReviewsPerDay).toBeNull()
    expect(DEFAULT_DECK_OPTIONS.maxIntervalDays).toBeNull()
    expect(DEFAULT_DECK_OPTIONS.easyWeekdays).toBe(0)
    expect(DEFAULT_DECK_OPTIONS.siblingHoldDays).toBe(1)
    expect(DEFAULT_DECK_OPTIONS.newCardOrder).toBe('added')
    expect(DEFAULT_DECK_OPTIONS.newCardsIgnoreReviewCap).toBe(false)
  })
  it('accepts valid patches and keeps untouched fields', () => {
    const r = mergeDeckOptions(DEFAULT_DECK_OPTIONS, {
      maxReviewsPerDay: 200,
      maxIntervalDays: 365,
    })
    expect(r.ok && r.options.maxReviewsPerDay).toBe(200)
    expect(r.ok && r.options.siblingHoldDays).toBe(1)
  })
  it('null turns a cap off', () => {
    const on = { ...DEFAULT_DECK_OPTIONS, maxReviewsPerDay: 50 }
    const r = mergeDeckOptions(on, { maxReviewsPerDay: null })
    expect(r.ok && r.options.maxReviewsPerDay).toBeNull()
  })
  it.each([
    [{ maxReviewsPerDay: 0 }, 'maxReviewsPerDay'],
    [{ maxReviewsPerDay: 1.5 }, 'maxReviewsPerDay'],
    [{ maxReviewsPerDay: 10000 }, 'maxReviewsPerDay'],
    [{ maxIntervalDays: 3 }, 'maxIntervalDays'],
    [{ newCardOrder: 'shuffle' }, 'newCardOrder'],
    [{ siblingHoldDays: -1 }, 'siblingHoldDays'],
    [{ siblingHoldDays: 31 }, 'siblingHoldDays'],
    [{ easyWeekdays: 127 }, 'easyWeekdays'],
    [{ easyWeekdays: -1 }, 'easyWeekdays'],
    [{ newCardsIgnoreReviewCap: 'yes' }, 'newCardsIgnoreReviewCap'],
  ])('refuses %j', (patch, field) => {
    const r = mergeDeckOptions(DEFAULT_DECK_OPTIONS, patch)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.field).toBe(field)
  })
  it('the floor is exactly 4 days', () => {
    expect(mergeDeckOptions(DEFAULT_DECK_OPTIONS, { maxIntervalDays: 4 }).ok).toBe(true)
  })
  it('ignores unknown keys and non-object input', () => {
    expect(mergeDeckOptions(DEFAULT_DECK_OPTIONS, { nope: 1 }).ok).toBe(true)
    expect(mergeDeckOptions(DEFAULT_DECK_OPTIONS, null).ok).toBe(true)
  })
})

describe('day keys', () => {
  it('computes weekday, diff and add across a month end', () => {
    expect(weekdayOf(MON)).toBe(1)
    expect(addDays(MON, 1)).toBe('2026-12-01')
    expect(dayDiff('2026-11-28', '2026-12-02')).toBe(4)
    expect(dayDiff('2026-12-02', '2026-11-28')).toBe(-4)
  })
})

describe('max interval (MXI-001, MXI-002)', () => {
  it('clamps above the cap and leaves the rest alone', () => {
    expect(clampInterval(90, 30)).toEqual({ days: 30, clamped: true })
    expect(clampInterval(30, 30)).toEqual({ days: 30, clamped: false })
    expect(clampInterval(10, 30)).toEqual({ days: 10, clamped: false })
    expect(clampInterval(500, null)).toEqual({ days: 500, clamped: false })
  })
  it('never clamps a hand-placed date', () => {
    expect(clampInterval(400, 30, { handPlaced: true })).toEqual({ days: 400, clamped: false })
  })
  it('counts policy tension apart from hand placement', () => {
    const cards = [
      { scheduledDays: 10 },
      { scheduledDays: 60 },
      { scheduledDays: 90, handPlaced: true },
      { scheduledDays: 45, handPlaced: false },
    ]
    expect(countCapTension(cards, 30)).toEqual({ policy: 2, hand: 1 })
    expect(countCapTension(cards, null)).toEqual({ policy: 0, hand: 0 })
  })
})

describe('easy days (EZD-001)', () => {
  const sat = 1 << 6
  const sun = 1 << 0
  it('slack grows with the interval and is zero when short', () => {
    expect(slackDays(1)).toBe(0)
    expect(slackDays(2)).toBe(0)
    expect(slackDays(3)).toBe(1)
    expect(slackDays(6)).toBe(1)
    expect(slackDays(10)).toBe(2)
    expect(slackDays(40)).toBe(2)
    expect(slackDays(100)).toBe(5)
  })
  it('does nothing when no day is easy', () => {
    expect(applyEasyDays(MON, 12, 0)).toEqual({ days: 12, moved: false })
  })
  it('leaves a normal day alone', () => {
    expect(applyEasyDays(MON, 3, sat)).toEqual({ days: 3, moved: false })
  })
  it('keeps a short exact interval even on an easy day', () => {
    // Monday + 2 = Wednesday; make Wednesday easy.
    expect(applyEasyDays(MON, 2, 1 << 3)).toEqual({ days: 2, moved: false })
  })
  it('moves off a Saturday to the earlier Friday within slack', () => {
    // Monday + 5 = Saturday. slack 1. Friday (4) is normal.
    expect(applyEasyDays(MON, 5, sat)).toEqual({ days: 4, moved: true })
  })
  it('moves later when the earlier day is also easy', () => {
    // Friday and Saturday easy: Monday + 5 is Saturday, 4 is Friday, 6 is Sunday normal.
    expect(applyEasyDays(MON, 5, sat | (1 << 5))).toEqual({ days: 6, moved: true })
  })
  it('stays exact when the whole window is easy', () => {
    expect(applyEasyDays(MON, 5, sat | (1 << 5) | sun)).toEqual({ days: 5, moved: false })
  })
  it('never moves a date into the past', () => {
    // Monday + 3 = Thursday easy; slack 1 earlier is Wed (2), still future, fine.
    expect(applyEasyDays(MON, 3, 1 << 4).days).toBe(2)
    // Tuesday-start with interval 3 and Wednesday...: earlier candidate must be >= 1.
    expect(applyEasyDays(MON, 3, (1 << 4) | (1 << 3)).days).toBe(4)
  })
  it('orders weekdays from the learner week start', () => {
    expect(weekdayDisplayOrder(0)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(weekdayDisplayOrder(6)).toEqual([6, 0, 1, 2, 3, 4, 5])
    expect(weekdayDisplayOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0])
    expect(weekdayDisplayOrder(-1)).toEqual([6, 0, 1, 2, 3, 4, 5])
  })
  it('toggles a weekday bit both ways', () => {
    const m = toggleEasyWeekday(0, 5)
    expect(m).toBe(32)
    expect(toggleEasyWeekday(m, 5)).toBe(0)
  })
})

describe('daily review cap (DRL-001..003)', () => {
  const rev = (id: number, due: string) => ({ id, state: 2, due })
  const step = (id: number) => ({ id, state: 1, due: '2026-11-30T05:00:00Z' })
  const relearn = (id: number) => ({ id, state: 3, due: '2026-11-30T05:00:00Z' })
  const due = [
    rev(1, '2026-11-29T00:00:00Z'),
    rev(2, '2026-11-25T00:00:00Z'),
    rev(3, '2026-11-27T00:00:00Z'),
    rev(4, '2026-11-28T00:00:00Z'),
    step(10),
    relearn(11),
  ]
  it('is uncapped by default and serves everything', () => {
    const p = planReviewCap(due, null, 0)
    expect(p.state).toBe('uncapped')
    expect(p.serve).toHaveLength(6)
    expect(p.remainder).toBe(0)
    expect(p.budgetLeft).toBeNull()
  })
  it('serves most overdue first and names the remainder', () => {
    const p = planReviewCap(due, 2, 0)
    expect(p.serve.filter((id) => id < 10)).toEqual([2, 3])
    expect(p.remainder).toBe(2)
    expect(p.state).toBe('capped')
  })
  it('learning steps continue past the cap', () => {
    const p = planReviewCap(due, 1, 5)
    expect(p.serve).toEqual([10, 11])
    expect(p.remainder).toBe(4)
    expect(p.state).toBe('capped')
  })
  it('subtracts reviews already served today', () => {
    const p = planReviewCap(due, 3, 2)
    expect(p.serve.filter((id) => id < 10)).toEqual([2])
    expect(p.remainder).toBe(3)
  })
  it('is open while budget remains after serving everything', () => {
    const p = planReviewCap(due, 10, 0)
    expect(p.state).toBe('open')
    expect(p.budgetLeft).toBe(6)
    expect(p.remainder).toBe(0)
  })
  it('breaks due ties by id so the order is stable', () => {
    const p = planReviewCap([rev(9, '2026-11-20T00:00:00Z'), rev(5, '2026-11-20T00:00:00Z')], 1, 0)
    expect(p.serve).toEqual([5])
  })
  it('holds new cards at a spent cap by default and passes them with the toggle', () => {
    const plan = planReviewCap(due, 2, 0)
    expect(newCardsAllowed({ maxReviewsPerDay: 2, newCardsIgnoreReviewCap: false }, plan)).toBe(
      false,
    )
    expect(newCardsAllowed({ maxReviewsPerDay: 2, newCardsIgnoreReviewCap: true }, plan)).toBe(true)
    const open = planReviewCap(due, 50, 0)
    expect(newCardsAllowed({ maxReviewsPerDay: 50, newCardsIgnoreReviewCap: false }, open)).toBe(
      true,
    )
  })
  it('states which rule ended the day', () => {
    const plan = planReviewCap(due, 2, 0)
    expect(capStateLine({ newCardsIgnoreReviewCap: false }, plan)).toBe(
      'Review cap reached; new cards held. 2 reviews wait for tomorrow.',
    )
    expect(capStateLine({ newCardsIgnoreReviewCap: true }, plan)).toBe(
      'Review cap reached; new cards continue. 2 reviews wait for tomorrow.',
    )
    expect(capStateLine({ newCardsIgnoreReviewCap: false }, planReviewCap(due, 50, 0))).toBeNull()
    const one = planReviewCap(
      [rev(1, '2026-11-29T00:00:00Z'), rev(2, '2026-11-29T01:00:00Z')],
      1,
      0,
    )
    expect(capStateLine({ newCardsIgnoreReviewCap: false }, one)).toContain('1 review wait')
  })
})

describe('sibling hold (SNI-001, SNI-002)', () => {
  const st = (over: Partial<NoteSiblingState>): NoteSiblingState => ({ lastIntroDay: MON, ...over })
  it('no history or hold off means eligible', () => {
    expect(siblingEligible(undefined, 1, MON)).toBe(true)
    expect(siblingEligible(st({ lastIntroDay: null }), 1, MON)).toBe(true)
    expect(siblingEligible(st({}), 0, MON)).toBe(true)
  })
  it('waits the stated day count and counts day keys, not hours', () => {
    expect(siblingEligible(st({}), 1, MON)).toBe(false)
    expect(siblingEligible(st({}), 1, addDays(MON, 1))).toBe(true)
    expect(siblingEligible(st({}), 3, addDays(MON, 2))).toBe(false)
    expect(siblingEligible(st({}), 3, addDays(MON, 3))).toBe(true)
  })
  it('deletion releases and suspension keeps the hold', () => {
    expect(siblingEligible(st({ introducedDeleted: true }), 1, MON)).toBe(true)
    expect(siblingEligible(st({ introducedSuspended: true }), 1, addDays(MON, 9))).toBe(false)
  })
})

describe('new card pick (NIO-001, NIO-002)', () => {
  const card = (
    id: number,
    noteId: number | null,
    addedSeq: number,
    extra: Partial<UnseenCard> = {},
  ): UnseenCard => ({
    id,
    noteId,
    addedSeq,
    ...extra,
  })
  const base = {
    holdDays: 1,
    today: MON,
    notes: new Map<number, NoteSiblingState>(),
    rng: () => 0,
  }
  it('added order follows insertion sequence, not input order', () => {
    const unseen = [card(3, null, 30), card(1, null, 10), card(2, null, 20)]
    expect(pickNewCards({ ...base, unseen, count: 2, order: 'added' }).picked).toEqual([1, 2])
  })
  it('added order is the same wherever the list arrives from (two devices)', () => {
    const a = [card(1, null, 1), card(2, null, 2), card(3, null, 3)]
    const b = [...a].reverse()
    expect(pickNewCards({ ...base, unseen: a, count: 3, order: 'added' }).picked).toEqual(
      pickNewCards({ ...base, unseen: b, count: 3, order: 'added' }).picked,
    )
  })
  it('random draws uniformly from the pool at pick time', () => {
    const unseen = [card(1, null, 1), card(2, null, 2), card(3, null, 3), card(4, null, 4)]
    const seq = [0.99, 0, 0.5]
    let i = 0
    const rng = () => seq[i++ % seq.length]!
    const r = pickNewCards({ ...base, unseen, count: 3, order: 'random', rng })
    expect(r.picked).toEqual([4, 1, 3])
  })
  it('skips suspended and hand-placed cards', () => {
    const unseen = [
      card(1, null, 1, { suspended: true }),
      card(2, null, 2, { handPlaced: true }),
      card(3, null, 3),
    ]
    expect(pickNewCards({ ...base, unseen, count: 5, order: 'added' }).picked).toEqual([3])
  })
  it('introduces one card of a two-card note on day one and the second after the hold', () => {
    const unseen = [card(1, 7, 1), card(2, 7, 2)]
    const day1 = pickNewCards({ ...base, unseen, count: 5, order: 'added' })
    expect(day1.picked).toEqual([1])
    expect(day1.held).toBe(1)
    const notes = new Map([[7, { lastIntroDay: MON }]])
    const same = pickNewCards({ ...base, unseen: [card(2, 7, 2)], count: 5, order: 'added', notes })
    expect(same.picked).toEqual([])
    const next = pickNewCards({
      ...base,
      unseen: [card(2, 7, 2)],
      count: 5,
      order: 'added',
      notes,
      today: addDays(MON, 1),
    })
    expect(next.picked).toEqual([2])
  })
  it('hold off lets both siblings in together', () => {
    const unseen = [card(1, 7, 1), card(2, 7, 2)]
    expect(pickNewCards({ ...base, unseen, count: 5, order: 'added', holdDays: 0 }).picked).toEqual(
      [1, 2],
    )
  })
  it('previews only in added order', () => {
    const unseen = [card(2, null, 2), card(1, null, 1), card(3, null, 3), card(4, null, 4)]
    expect(newQueuePreview(unseen, 'added', 2)).toEqual({ kind: 'preview', ids: [1, 2] })
    expect(newQueuePreview(unseen, 'random')).toEqual({ kind: 'count', count: 4 })
  })
})

describe('adjustScheduledInterval', () => {
  const now = '2026-11-30T10:00:00.000Z'
  const base = { state: 2, scheduledDays: 90, due: '2027-02-28T10:00:00.000Z' }
  it('does nothing without a policy', () => {
    const r = adjustScheduledInterval({ maxIntervalDays: null, easyWeekdays: 0 }, base, now)
    expect(r).toMatchObject({ scheduledDays: 90, due: base.due, clamped: false })
  })
  it('lands a long interval at the cap and moves due to match', () => {
    const r = adjustScheduledInterval({ maxIntervalDays: 30, easyWeekdays: 0 }, base, now)
    expect(r.scheduledDays).toBe(30)
    expect(r.clamped).toBe(true)
    expect(r.due).toBe('2026-12-30T10:00:00.000Z')
  })
  it('leaves learning steps and sub-day results alone', () => {
    const o = { maxIntervalDays: 4, easyWeekdays: 1 << 3 }
    expect(
      adjustScheduledInterval(o, { ...base, state: 1, scheduledDays: 0 }, now).scheduledDays,
    ).toBe(0)
    expect(
      adjustScheduledInterval(o, { ...base, state: 3, scheduledDays: 9 }, now).scheduledDays,
    ).toBe(9)
  })
  it('moves off an easy day and never above the cap', () => {
    // Monday + 5 is Saturday.
    const r = adjustScheduledInterval(
      { maxIntervalDays: 5, easyWeekdays: 1 << 6 },
      { state: 2, scheduledDays: 5, due: '' },
      now,
    )
    expect(r.scheduledDays).toBe(4)
    expect(r.movedOffEasyDay).toBe(true)
    const capped = adjustScheduledInterval(
      { maxIntervalDays: 5, easyWeekdays: (1 << 6) | (1 << 5) },
      { state: 2, scheduledDays: 5, due: '' },
      now,
    )
    expect(capped.scheduledDays).toBeLessThanOrEqual(5)
  })
  it('uses the learner day key when given', () => {
    // Learner day is Tuesday, so +4 is Saturday.
    const r = adjustScheduledInterval(
      { maxIntervalDays: null, easyWeekdays: 1 << 6 },
      { state: 2, scheduledDays: 4, due: '' },
      now,
      '2026-12-01',
    )
    expect(r.scheduledDays).toBe(3)
  })
})
