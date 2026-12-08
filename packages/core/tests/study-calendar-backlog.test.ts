/**
 * The backlog plan: where missed sessions go, and what a day can still take.
 *
 * The cases that matter are the ones a learner meets: a day that is already
 * full, a weekday the learner does not study, a horizon that runs out, and the
 * hour that must not drift when the day changes.
 */
import { describe, expect, it } from 'vitest'
import { BACKLOG_HORIZON_DAYS, planBacklog, type TimedSession } from '../src/study-calendar'
import type { StudyCapacity, WeekdayCapacity } from '../src/planner/capacity'

const CAIRO = 'Africa/Cairo'
const TODAY = '2026-12-03' // a Thursday

/** 09:00-11:00 on every weekday: 120 minutes a day. */
function capacity(over: Partial<StudyCapacity> = {}): StudyCapacity {
  return {
    hours: Array.from({ length: 7 }, () => ({ startMinute: 9 * 60, endMinute: 11 * 60 })),
    reviewCeiling: 30,
    ...over,
  }
}

function session(over: Partial<TimedSession> = {}): TimedSession {
  return {
    id: 'task-1',
    taskId: 1,
    title: 'Task 1',
    day: '2026-12-02',
    startMinute: 600,
    endMinute: 660,
    minutes: 60,
    trackedMinutes: 0,
    ...over,
  }
}

describe('the backlog plan', () => {
  it('fills the earliest day with room first, and never twice over', () => {
    const plan = planBacklog({
      missed: [session({ id: 'task-1' }), session({ id: 'task-2', taskId: 2 })],
      sessions: [
        session({ id: 'task-1' }),
        session({ id: 'task-2', taskId: 2 }),
        // 60 of today's 120 minutes are already booked.
        session({ id: 'task-9', taskId: 9, day: TODAY, startMinute: 540, endMinute: 600 }),
      ],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
    })
    expect(plan.moves.map((m) => [m.session.id, m.toDay])).toEqual([
      ['task-1', TODAY],
      ['task-2', '2026-12-04'],
    ])
    expect(plan.leftOver).toEqual([])
    expect(plan.hitHorizon).toBe(false)
  })

  it('moves a kept hour that has already passed to tomorrow, not back onto today', () => {
    const plan = planBacklog({
      missed: [session({ id: 'task-1', startMinute: 600, endMinute: 660 })],
      sessions: [session({ id: 'task-1', startMinute: 600, endMinute: 660 })],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 660, // 11:00: the 10:00 session has gone
      zone: CAIRO,
    })
    expect(plan.moves.map((m) => [m.session.id, m.toDay, m.timeMinute])).toEqual([
      ['task-1', '2026-12-04', 600],
    ])
  })

  it('still lands on today when the kept hour is still ahead', () => {
    const plan = planBacklog({
      missed: [session({ id: 'task-1', startMinute: 600, endMinute: 660 })],
      sessions: [session({ id: 'task-1', startMinute: 600, endMinute: 660 })],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 540, // 09:00: the 10:00 session is still to come
      zone: CAIRO,
    })
    expect(plan.moves.map((m) => [m.session.id, m.toDay, m.timeMinute])).toEqual([
      ['task-1', TODAY, 600],
    ])
  })

  it('lands on today at exactly the hour, which has not started yet', () => {
    const plan = planBacklog({
      missed: [session({ id: 'task-1', startMinute: 600, endMinute: 660 })],
      sessions: [session({ id: 'task-1', startMinute: 600, endMinute: 660 })],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 600, // 10:00 exactly
      zone: CAIRO,
    })
    expect(plan.moves.map((m) => [m.session.id, m.toDay, m.timeMinute])).toEqual([
      ['task-1', TODAY, 600],
    ])
  })

  it('skips a weekday the learner does not study', () => {
    // 2026-12-03 is a Thursday (4). Give Thursday no study hours.
    const hours: WeekdayCapacity[] = Array.from({ length: 7 }, () => ({
      startMinute: 9 * 60,
      endMinute: 11 * 60,
    }))
    hours[4] = null
    const plan = planBacklog({
      missed: [session()],
      sessions: [session()],
      capacity: { hours, reviewCeiling: 30 },
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
    })
    expect(plan.moves[0]!.toDay).toBe('2026-12-04')
  })

  it('reports a horizon that ran out instead of dropping the session', () => {
    const plan = planBacklog({
      missed: [session()],
      sessions: [
        session(),
        session({ id: 'task-9', taskId: 9, day: TODAY, startMinute: 540, endMinute: 660 }),
      ],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
      horizonDays: 1,
    })
    expect(plan.moves).toEqual([])
    expect(plan.leftOver.map((s) => s.id)).toEqual(['task-1'])
    expect(plan.hitHorizon).toBe(true)
    expect(plan.message).toContain('No room')
  })

  it('keeps the hour and changes only the day', () => {
    const plan = planBacklog({
      missed: [session({ startMinute: 600 })],
      sessions: [session({ startMinute: 600 })],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
    })
    // 10:00 in Cairo is 08:00Z, on the day it moved to.
    expect(plan.moves[0]).toMatchObject({
      toDay: TODAY,
      timeMinute: 600,
      due: '2026-12-03T08:00:00.000Z',
    })
  })

  it('lets a session with no estimate take the first day with any room', () => {
    const plan = planBacklog({
      missed: [session({ minutes: 0, endMinute: 600 })],
      sessions: [session({ minutes: 0, endMinute: 600 })],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
    })
    expect(plan.moves[0]!.toDay).toBe(TODAY)
  })

  it('says nothing was missed when nothing is', () => {
    const plan = planBacklog({
      missed: [],
      sessions: [],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
    })
    expect(plan.moves).toEqual([])
    expect(plan.message).toBe('Nothing was missed.')
    expect(plan.searchedDays).toBe(BACKLOG_HORIZON_DAYS)
  })

  it('is the same plan whatever order the missed sessions arrive in', () => {
    const a = session({ id: 'task-1' })
    const b = session({ id: 'task-2', taskId: 2, day: '2026-12-01' })
    const one = planBacklog({
      missed: [a, b],
      sessions: [a, b],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
    })
    const two = planBacklog({
      missed: [b, a],
      sessions: [b, a],
      capacity: capacity(),
      today: TODAY,
      nowMinute: 0,
      zone: CAIRO,
    })
    expect(one).toEqual(two)
    // The older miss goes first.
    expect(one.moves.map((m) => m.session.id)).toEqual(['task-2', 'task-1'])
  })

  it('refuses a horizon outside the range instead of clamping it', () => {
    expect(() =>
      planBacklog({
        missed: [],
        sessions: [],
        capacity: capacity(),
        today: TODAY,
        nowMinute: 0,
        zone: CAIRO,
        horizonDays: 0,
      }),
    ).toThrow(RangeError)
  })
})
