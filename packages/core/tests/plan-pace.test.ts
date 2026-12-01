import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PRESET,
  applyOvercommit,
  breakAfter,
  breakMayStart,
  canSkipWorkInterval,
  normalizePreset,
  onLeave,
  overcommitOffer,
  skipBreak,
  studyMinutes,
} from '../src/study-plan-rules/session-breaks'
import {
  MODEL_MAX_PER_DAY,
  catchUpTargetFor,
  ceilingReport,
  defer,
  drop,
  firstDayMissWarning,
  planCatchUp,
  rebalanceCandidates,
  restore,
  roomLeft,
  showSlippageWarning,
  slippage,
  validateCeiling,
  type PlanItem,
} from '../src/study-plan-rules/pace'

describe('breaks (PLN-131)', () => {
  it('defaults to 25 and 5 with a long break every 4', () => {
    expect(normalizePreset(null)).toEqual(DEFAULT_PRESET)
    expect(normalizePreset({ workMin: 50, breakMin: 0, longEvery: 1.5 })).toEqual({
      ...DEFAULT_PRESET,
      workMin: 50,
    })
  })

  it('uses the long break on every nth interval', () => {
    expect(breakAfter(3, DEFAULT_PRESET)).toEqual({ kind: 'short', minutes: 5 })
    expect(breakAfter(4, DEFAULT_PRESET)).toEqual({ kind: 'long', minutes: 15 })
    expect(breakAfter(8, DEFAULT_PRESET).kind).toBe('long')
    expect(breakAfter(0, DEFAULT_PRESET).kind).toBe('short')
  })

  it('waits for the card to be graded', () => {
    expect(breakMayStart({ phase: 'work', intervalElapsed: true, answeringCard: true })).toBe(false)
    expect(breakMayStart({ phase: 'work', intervalElapsed: true, answeringCard: false })).toBe(true)
    expect(breakMayStart({ phase: 'work', intervalElapsed: false, answeringCard: false })).toBe(
      false,
    )
    expect(breakMayStart({ phase: 'break', intervalElapsed: true, answeringCard: false })).toBe(
      false,
    )
  })

  it('records a skipped break and never offers skipping work', () => {
    expect(skipBreak({ completedIntervals: 2, skippedBreaks: 0 })).toEqual({
      completedIntervals: 2,
      skippedBreaks: 1,
    })
    expect(canSkipWorkInterval).toBe(false)
  })

  it('keeps the count on a break and asks mid-interval', () => {
    expect(onLeave('break')).toEqual({ keepCount: true })
    expect(onLeave('work')).toEqual({ ask: 'keep-or-discard-interval' })
  })

  it('counts only work toward study time', () => {
    expect(
      studyMinutes([
        { phase: 'work', minutes: 25 },
        { phase: 'break', minutes: 5 },
        { phase: 'work', minutes: -3 },
      ]),
    ).toBe(25)
  })
})

describe('overcommitted day (PLN-111)', () => {
  const days = Array.from({ length: 40 }, (_, i) => ({
    day: `d${i}`,
    freeMinutes: i === 35 ? 90 : i === 3 ? 60 : 0,
  }))

  it('finds the next day with room within 31 days', () => {
    expect(overcommitOffer(days, 45).nextDayWithRoom).toBe('d3')
    expect(overcommitOffer(days, 80).nextDayWithRoom).toBeNull()
  })

  it('always offers both choices and never decides silently', () => {
    expect(overcommitOffer([], 30)).toEqual({
      nextDayWithRoom: null,
      choices: ['defer', 'schedule-anyway'],
      silent: false,
    })
  })

  it('defers with no block or schedules outside hours', () => {
    expect(applyOvercommit('defer')).toEqual({
      block: false,
      outsideHours: false,
      moveToTomorrow: true,
    })
    expect(applyOvercommit('schedule-anyway')).toEqual({
      block: true,
      outsideHours: true,
      moveToTomorrow: false,
    })
  })
})

const week = (done: number[], target = 20) =>
  done.map((d, i) => ({ day: `d${i}`, target, done: d }))

describe('slippage (PLN-181)', () => {
  it('says nothing without a target or enough data', () => {
    expect(slippage(week([0, 0, 0, 0, 0, 0, 0], 0))).toEqual({ kind: 'none', reason: 'no-target' })
    expect(slippage(week([20, 20, 0, 0]))).toEqual({ kind: 'none', reason: 'not-enough-data' })
  })

  it('does not warn on one bad day', () => {
    expect(slippage(week([20, 20, 20, 20, 20, 20, 2]))).toEqual({ kind: 'none', reason: 'on-pace' })
  })

  it('warns after two consecutive days under half of target, with the gap and its assumption', () => {
    expect(slippage(week([20, 20, 20, 20, 20, 4, 2]))).toEqual({
      kind: 'behind',
      gapItems: 34,
      gapDays: 1.7,
      assumption: 'current-7-day-pace',
    })
  })

  it('recomputes from the data, so catching up clears it', () => {
    expect(slippage(week([20, 20, 20, 20, 20, 4, 20]))).toEqual({ kind: 'none', reason: 'on-pace' })
  })

  it('shows once a week unless the gap widens, and a dismissal never hides a widening gap', () => {
    const day = 24 * 60 * 60 * 1000
    expect(showSlippageWarning(30, null, null, 0)).toBe(true)
    expect(showSlippageWarning(30, { at: 0, gap: 30 }, null, 2 * day)).toBe(false)
    expect(showSlippageWarning(40, { at: 0, gap: 30 }, null, 2 * day)).toBe(true)
    expect(showSlippageWarning(30, { at: 0, gap: 30 }, null, 8 * day)).toBe(true)
    expect(showSlippageWarning(30, null, 30, 0)).toBe(false)
    expect(showSlippageWarning(31, null, 30, 0)).toBe(true)
  })
})

describe('catch-up mode (PLN-183)', () => {
  const base = {
    currentTarget: 30,
    wantedTarget: 60,
    ceiling: null,
    days: 5,
    startDay: '2026-12-01',
    active: false,
  }

  it('plans a raised target with an end date and the previous value to return to', () => {
    const r = planCatchUp(base)
    expect(r).toEqual({
      ok: true,
      plan: {
        newTarget: 60,
        appliedLimit: 'none',
        days: 5,
        startDay: '2026-12-01',
        endDay: '2026-12-05',
        returnTarget: 30,
      },
    })
  })

  it('limits to the person ceiling and says which limit applied', () => {
    expect(planCatchUp({ ...base, ceiling: 45 })).toMatchObject({
      ok: true,
      plan: { newTarget: 45, appliedLimit: 'user-ceiling' },
    })
    expect(planCatchUp({ ...base, wantedTarget: 900, ceiling: 900 })).toMatchObject({
      ok: true,
      plan: { newTarget: MODEL_MAX_PER_DAY, appliedLimit: 'model-cap' },
    })
  })

  it('refuses stacking, odd lengths and a target with no room', () => {
    expect(planCatchUp({ ...base, active: true })).toEqual({ ok: false, reason: 'already-active' })
    expect(planCatchUp({ ...base, days: 4 })).toEqual({ ok: false, reason: 'bad-length' })
    expect(planCatchUp({ ...base, ceiling: 30 })).toEqual({ ok: false, reason: 'no-room' })
  })

  it('returns to the previous target after the end or an early stop', () => {
    const plan = (planCatchUp(base) as { ok: true; plan: Parameters<typeof catchUpTargetFor>[0] })
      .plan
    expect(catchUpTargetFor(plan, '2026-12-03', null)).toBe(60)
    expect(catchUpTargetFor(plan, '2026-12-06', null)).toBe(30)
    expect(catchUpTargetFor(plan, '2026-12-04', '2026-12-04')).toBe(30)
    expect(catchUpTargetFor(plan, '2026-11-30', null)).toBe(30)
  })

  it('warns once about a missed first day', () => {
    expect(firstDayMissWarning(true, false)).toBe(true)
    expect(firstDayMissWarning(true, true)).toBe(false)
    expect(firstDayMissWarning(false, false)).toBe(false)
  })
})

describe('daily ceiling (PLN-185)', () => {
  it('cannot exceed the model cap', () => {
    expect(validateCeiling({ items: 500, minutes: null })).toEqual({ ok: true })
    expect(validateCeiling({ items: 501, minutes: null })).toEqual({
      ok: false,
      error: 'above_model_cap',
    })
    expect(validateCeiling({ items: 0, minutes: null })).toEqual({
      ok: false,
      error: 'not_positive',
    })
    expect(validateCeiling({ items: 10, minutes: -1 })).toEqual({
      ok: false,
      error: 'not_positive',
    })
  })

  it('marks full days and flags days over a lowered ceiling without deleting', () => {
    const days = [
      { day: 'a', items: 30, minutes: 40 },
      { day: 'b', items: 20, minutes: 90 },
      { day: 'c', items: 10, minutes: 10 },
    ]
    expect(ceilingReport(days, { items: 30, minutes: 60 })).toEqual({
      full: ['a', 'b'],
      over: ['b'],
    })
    expect(ceilingReport(days, { items: 25, minutes: null })).toEqual({ full: ['a'], over: ['a'] })
  })

  it('reports the room left, never negative', () => {
    expect(roomLeft({ day: 'a', items: 35, minutes: 10 }, { items: 30, minutes: 60 })).toEqual({
      items: 0,
      minutes: 50,
    })
    expect(roomLeft({ day: 'a', items: 5, minutes: 10 }, { items: 30, minutes: null })).toEqual({
      items: 25,
      minutes: null,
    })
  })
})

describe('defer and drop (PLN-184)', () => {
  const item: PlanItem = {
    id: 'i',
    plannedDay: '2026-12-01',
    deferrals: 0,
    hardDeadline: '2026-12-10',
  }

  it('defers to a chosen day and keeps the item', () => {
    const r = defer(item, '2026-12-05')
    expect(r).toMatchObject({
      ok: true,
      offerDrop: false,
      item: { plannedDay: '2026-12-05', deferrals: 1 },
    })
  })

  it('refuses a defer past a hard deadline and names it', () => {
    expect(defer(item, '2026-12-11')).toEqual({
      ok: false,
      error: 'past_hard_deadline',
      deadline: '2026-12-10',
    })
  })

  it('offers a drop after three deferrals in a row', () => {
    let cur = item
    let offered = false
    for (const day of ['2026-12-02', '2026-12-03', '2026-12-04']) {
      const r = defer(cur, day)
      if (!r.ok) throw new Error('unexpected')
      cur = r.item
      offered = r.offerDrop
    }
    expect(offered).toBe(true)
  })

  it('drops with a coded reason and a capped note', () => {
    expect(drop(item, 'no-time', 'x'.repeat(280), 100)).toMatchObject({ ok: true })
    expect(drop(item, 'no-time', 'x'.repeat(281), 100)).toEqual({
      ok: false,
      error: 'text_too_long',
    })
    expect(drop(item, 'bogus' as never, undefined, 100)).toEqual({ ok: false, error: 'bad_reason' })
  })

  it('keeps a dropped item out of a rebalance and restores it within 30 days', () => {
    const d = drop(item, 'no-time', undefined, 1000)
    if (!d.ok) throw new Error('unexpected')
    expect(rebalanceCandidates([item, d.item])).toEqual([item])
    const day = 24 * 60 * 60 * 1000
    expect(restore(d.item, 1000 + 29 * day)).toEqual({ ok: true, item })
    expect(restore(d.item, 1000 + 31 * day)).toEqual({ ok: false, error: 'window_closed' })
    expect(restore(item, 0)).toEqual({ ok: false, error: 'not_dropped' })
  })
})
