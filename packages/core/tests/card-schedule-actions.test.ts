/**
 * Card schedule actions (spec 10.68 FGT-001, FGT-003; spec 10.51 RSC-001): forget returns the memory
 * state to new and names what is lost, set-due replaces one date in the learner's own day, and undo
 * only restores a card that is still as the action left it.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_SET_DUE_DAYS,
  scheduleDayNumber,
  isScheduleFields,
  scheduleLocalDayKey,
  localDayStartIso,
  planForget,
  planSetDue,
  planUndo,
  sameSchedule,
  scheduleFieldsOf,
  type ScheduleFields,
} from '../src/cards/schedule-actions'

const NOW = new Date('2026-12-02T22:30:00.000Z')

const review = (over: Partial<ScheduleFields> = {}): ScheduleFields => ({
  state: 2,
  due: '2026-12-09T09:00:00.000Z',
  stability: 18.46,
  difficulty: 5.2,
  elapsedDays: 12,
  scheduledDays: 18,
  reps: 9,
  lapses: 2,
  lastReview: '2026-11-21T09:00:00.000Z',
  learningStep: 0,
  ...over,
})

const fresh = (): ScheduleFields => ({
  state: 0,
  due: '2026-11-01T00:00:00.000Z',
  stability: 0,
  difficulty: 0,
  elapsedDays: 0,
  scheduledDays: 0,
  reps: 0,
  lapses: 0,
  lastReview: null,
  learningStep: 0,
})

describe('forget', () => {
  it('returns every memory field to a new card and names what is lost', () => {
    const plan = planForget(review(), NOW)
    if (!plan.ok) throw new Error('expected a plan')
    expect(plan.after).toEqual({ ...fresh(), due: NOW.toISOString() })
    expect(plan.lost).toEqual({ reps: 9, lapses: 2, stabilityDays: 18.5, state: 2 })
    expect(plan.before).toEqual(review())
  })

  it('refuses a card that is new and never reviewed', () => {
    expect(planForget(fresh(), NOW)).toEqual({ ok: false, refusal: 'nothing_to_forget' })
  })

  it('still forgets a card that is back in learning with reps on the record', () => {
    const plan = planForget(review({ state: 1, reps: 1, lapses: 0, stability: 0.4 }), NOW)
    expect(plan.ok).toBe(true)
  })

  it('forgets a relearning card whose lapses are all that is left', () => {
    expect(planForget(fresh_with({ lapses: 1 }), NOW).ok).toBe(true)
  })

  it('does not change the input', () => {
    const card = review()
    planForget(card, NOW)
    expect(card).toEqual(review())
  })
})

function fresh_with(over: Partial<ScheduleFields>): ScheduleFields {
  return { ...fresh(), ...over }
}

describe('the learner day', () => {
  it('reads UTC+2 (offset -120) as the next day after 22:00 UTC', () => {
    expect(scheduleLocalDayKey(NOW, -120)).toBe('2026-12-03')
    expect(scheduleLocalDayKey(NOW, 0)).toBe('2026-12-02')
    expect(scheduleLocalDayKey(NOW, 300)).toBe('2026-12-02')
  })

  it('starts a local day at the UTC instant that opens it', () => {
    expect(localDayStartIso('2026-12-10', -120)).toBe('2026-12-09T22:00:00.000Z')
    expect(localDayStartIso('2026-12-10', 300)).toBe('2026-12-10T05:00:00.000Z')
  })

  it('rejects dates that do not exist', () => {
    expect(scheduleDayNumber('2026-02-30')).toBeNull()
    expect(scheduleDayNumber('2026-13-01')).toBeNull()
    expect(scheduleDayNumber('12/02/2026')).toBeNull()
    expect(scheduleDayNumber('2028-02-29')).not.toBeNull()
    expect(scheduleDayNumber('2027-02-29')).toBeNull()
  })
})

describe('set the due date by hand', () => {
  it('moves only the due date and leaves the memory alone', () => {
    const plan = planSetDue(review(), { day: '2026-12-20', offsetMinutes: -120 }, NOW)
    if (!plan.ok) throw new Error('expected a plan')
    expect(plan.after).toEqual({ ...review(), due: '2026-12-19T22:00:00.000Z' })
    expect(plan.after.stability).toBe(18.46)
    expect(plan.after.reps).toBe(9)
    expect(plan.direction).toBe('later')
    expect(plan.shiftDays).toBe(11)
    expect(plan.pulledForward).toBe(false)
  })

  it('says when a card is pulled forward before its scheduled day', () => {
    const plan = planSetDue(review(), { day: '2026-12-05', offsetMinutes: -120 }, NOW)
    if (!plan.ok) throw new Error('expected a plan')
    expect(plan.direction).toBe('earlier')
    expect(plan.shiftDays).toBe(-4)
    expect(plan.pulledForward).toBe(true)
  })

  it('compares days in the learner zone, not in UTC', () => {
    // 22:30 UTC on Dec 2 is already Dec 3 at UTC+2: Dec 3 is today, Dec 2 is the past.
    expect(planSetDue(review(), { day: '2026-12-03', offsetMinutes: -120 }, NOW).ok).toBe(true)
    expect(planSetDue(review(), { day: '2026-12-02', offsetMinutes: -120 }, NOW)).toEqual({
      ok: false,
      refusal: 'date_in_past',
    })
    expect(planSetDue(review(), { day: '2026-12-02', offsetMinutes: 0 }, NOW).ok).toBe(true)
  })

  it('refuses the day the card is already due on', () => {
    expect(planSetDue(review(), { day: '2026-12-09', offsetMinutes: 0 }, NOW)).toEqual({
      ok: false,
      refusal: 'same_day',
    })
  })

  it('refuses a new card, a past day, a far day and a bad key', () => {
    const at = (card: ScheduleFields, day: string) =>
      planSetDue(card, { day, offsetMinutes: 0 }, NOW)
    expect(at(fresh(), '2026-12-20')).toEqual({ ok: false, refusal: 'card_is_new' })
    expect(at(review(), '2026-12-01')).toEqual({ ok: false, refusal: 'date_in_past' })
    expect(at(review(), '2099-01-01')).toEqual({ ok: false, refusal: 'date_too_far' })
    expect(at(review(), 'tomorrow')).toEqual({ ok: false, refusal: 'bad_date' })
    expect(at(review(), '2026-02-31')).toEqual({ ok: false, refusal: 'bad_date' })
    expect(planSetDue(review(), { day: '2026-12-20', offsetMinutes: 9999 }, NOW)).toEqual({
      ok: false,
      refusal: 'bad_date',
    })
  })

  it('allows exactly the far limit and refuses one day past it', () => {
    const today = scheduleDayNumber('2026-12-02')!
    const key = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10)
    expect(
      planSetDue(review(), { day: key(today + MAX_SET_DUE_DAYS), offsetMinutes: 0 }, NOW).ok,
    ).toBe(true)
    expect(
      planSetDue(review(), { day: key(today + MAX_SET_DUE_DAYS + 1), offsetMinutes: 0 }, NOW),
    ).toEqual({ ok: false, refusal: 'date_too_far' })
  })

  it('handles an overdue card: setting a later day is "later" and not a pull forward', () => {
    const overdue = review({ due: '2026-11-20T09:00:00.000Z' })
    const plan = planSetDue(overdue, { day: '2026-12-10', offsetMinutes: 0 }, NOW)
    if (!plan.ok) throw new Error('expected a plan')
    expect(plan.direction).toBe('later')
    expect(plan.pulledForward).toBe(false)
  })
})

describe('undo', () => {
  it('restores the before snapshot while the card is as the action left it', () => {
    const plan = planForget(review(), NOW)
    if (!plan.ok) throw new Error('expected a plan')
    const undo = planUndo(plan.after, { before: plan.before, after: plan.after })
    expect(undo).toEqual({ ok: true, restore: review() })
  })

  it('refuses when the card was reviewed after the action', () => {
    const plan = planForget(review(), NOW)
    if (!plan.ok) throw new Error('expected a plan')
    const reviewed = { ...plan.after, state: 1, reps: 1, lastReview: '2026-12-03T08:00:00.000Z' }
    expect(planUndo(reviewed, { before: plan.before, after: plan.after })).toEqual({
      ok: false,
      refusal: 'card_changed_since',
    })
  })

  it('refuses a snapshot with a missing or wrong-typed field', () => {
    const good = review()
    const { stability: _drop, ...missing } = good
    expect(planUndo(good, { before: missing, after: good })).toEqual({
      ok: false,
      refusal: 'bad_snapshot',
    })
    expect(planUndo(good, { before: { ...good, due: 'soon' }, after: good }).ok).toBe(false)
    expect(planUndo(good, { before: { ...good, state: 7 }, after: good }).ok).toBe(false)
    expect(isScheduleFields(null)).toBe(false)
  })

  it('compares every scheduling field, one at a time', () => {
    const base = review()
    for (const key of Object.keys(base) as (keyof ScheduleFields)[]) {
      const changed = {
        ...base,
        [key]: key === 'due' || key === 'lastReview' ? '2030-01-01T00:00:00.000Z' : 99,
      }
      expect(sameSchedule(base, changed as ScheduleFields)).toBe(false)
    }
    expect(sameSchedule(base, scheduleFieldsOf({ ...base, extra: 1 } as never))).toBe(true)
  })
})
