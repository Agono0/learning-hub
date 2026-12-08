/**
 * Sessions, the overlaps between them, what became of them, and the whole
 * calendar read.
 *
 * The cases are the ones the timeline got wrong: two tasks promised at the same
 * hour, a session that ended an hour ago with nothing tracked, a card due late at
 * night that belongs to the next local day, and a task whose due value does not
 * parse.
 */
import { describe, expect, it } from 'vitest'
import {
  bookedMinutes,
  buildStudyCalendar,
  dueCountsByStudyDay,
  findOverlaps,
  sessionFromTask,
  sessionState,
  sessionsFromTasks,
  moveSessionToNextDay,
  taskDayKey,
  daysLate,
  type DueTaskLike,
  type TimedSession,
} from '../src/study-calendar'

const CAIRO = 'Africa/Cairo'

function task(over: Partial<DueTaskLike> = {}): DueTaskLike {
  return {
    id: 1,
    title: 'Read chapter 4',
    due: '2026-12-03T08:00:00.000Z', // 10:00 in Cairo
    dueWithTime: true,
    estimateMs: 90 * 60_000,
    timeSpentOnDay: {},
    ...over,
  }
}

describe('a task becomes a session only when it carries a time', () => {
  it('places a timed task on its local day at its own hour', () => {
    const session = sessionFromTask(task(), CAIRO)
    expect(session).toEqual({
      id: 'task-1',
      taskId: 1,
      title: 'Read chapter 4',
      day: '2026-12-03',
      startMinute: 600,
      endMinute: 690,
      minutes: 90,
      trackedMinutes: 0,
    })
  })

  it('leaves a date-only task alone: there is no hour to invent', () => {
    expect(sessionFromTask(task({ due: '2026-12-03', dueWithTime: false }), CAIRO)).toBeNull()
    expect(sessionFromTask(task({ due: null }), CAIRO)).toBeNull()
  })

  it('refuses a due value that does not parse rather than reading it as midnight', () => {
    expect(sessionFromTask(task({ due: 'next thursday' }), CAIRO)).toBeNull()
  })

  it('reads tracked time from the session day, not from another day', () => {
    const session = sessionFromTask(
      task({ timeSpentOnDay: { '2026-12-03': 30 * 60_000, '2026-12-02': 90 * 60_000 } }),
      CAIRO,
    )
    expect(session?.trackedMinutes).toBe(30)
  })

  it('keeps a task with no estimate as a zero-length point', () => {
    const session = sessionFromTask(task({ estimateMs: null }), CAIRO)
    expect(session?.minutes).toBe(0)
    expect(session?.startMinute).toBe(600)
    expect(session?.endMinute).toBe(600)
  })
})

describe('overlaps between sessions', () => {
  const at = (
    id: number,
    startMinute: number,
    minutes: number,
    day = '2026-12-03',
  ): TimedSession => ({
    id: `task-${id}`,
    taskId: id,
    title: `Task ${id}`,
    day,
    startMinute,
    endMinute: startMinute + minutes,
    minutes,
    trackedMinutes: 0,
  })

  it('names the pair and the minutes they share', () => {
    expect(findOverlaps([at(1, 600, 90), at(2, 660, 60)])).toEqual([
      { day: '2026-12-03', a: 'task-1', b: 'task-2', minutes: 30 },
    ])
  })

  it('does not call touching blocks an overlap', () => {
    expect(findOverlaps([at(1, 600, 60), at(2, 660, 60)])).toEqual([])
  })

  it('does not overlap across days', () => {
    expect(findOverlaps([at(1, 600, 90), at(2, 600, 90, '2026-12-04')])).toEqual([])
  })

  it('never overlaps a zero-length point', () => {
    expect(findOverlaps([at(1, 600, 0), at(2, 600, 60)])).toEqual([])
  })

  it('orders the pair by start then id, whatever the input order', () => {
    const a = findOverlaps([at(9, 600, 120), at(2, 620, 60)])
    const b = findOverlaps([at(2, 620, 60), at(9, 600, 120)])
    expect(a).toEqual(b)
    expect(a[0]).toMatchObject({ a: 'task-9', b: 'task-2' })
  })

  it('counts shared minutes once in the booked total', () => {
    expect(bookedMinutes([at(1, 600, 90), at(2, 660, 60), at(3, 800, 30)])).toBe(150)
  })
})

describe('what became of a session', () => {
  const session = (over: Partial<TimedSession> = {}): TimedSession => ({
    id: 'task-1',
    taskId: 1,
    title: 'Task 1',
    day: '2026-12-03',
    startMinute: 600,
    endMinute: 690,
    minutes: 90,
    trackedMinutes: 0,
    ...over,
  })
  const now = { today: '2026-12-03', nowMinute: 600 }

  it('calls yesterday without tracked time missed, and with tracked time done', () => {
    expect(sessionState(session({ day: '2026-12-02' }), now)).toBe('missed')
    expect(sessionState(session({ day: '2026-12-02', trackedMinutes: 10 }), now)).toBe('done')
  })

  it('reads today against the clock', () => {
    expect(sessionState(session(), now)).toBe('running')
    expect(sessionState(session({ startMinute: 700, endMinute: 760 }), now)).toBe('upcoming')
    expect(sessionState(session(), { today: '2026-12-03', nowMinute: 800 })).toBe('missed')
    expect(
      sessionState(session({ trackedMinutes: 90 }), { today: '2026-12-03', nowMinute: 800 }),
    ).toBe('done')
  })

  it('never calls a past day running', () => {
    expect(
      sessionState(session({ day: '2026-12-01' }), { today: '2026-12-03', nowMinute: 500 }),
    ).toBe('missed')
  })

  it('calls tomorrow upcoming', () => {
    expect(sessionState(session({ day: '2026-12-04' }), now)).toBe('upcoming')
  })

  it('counts how many days late a day is, and never a negative', () => {
    expect(daysLate('2026-12-01', '2026-12-03')).toBe(2)
    expect(daysLate('2026-12-03', '2026-12-03')).toBe(0)
    expect(daysLate('2026-12-05', '2026-12-03')).toBe(0)
  })
})

describe('cards per study day', () => {
  it('buckets a late-night review on the next local day', () => {
    // 23:30 UTC on 2026-12-02 is 01:30 on 2026-12-03 in Cairo.
    expect(dueCountsByStudyDay(['2026-12-02T23:30:00.000Z'], CAIRO)).toEqual({
      '2026-12-03': 1,
    })
  })

  it('drops a row it cannot read instead of guessing a day', () => {
    expect(dueCountsByStudyDay(['not a date', '2026-12-03T08:00:00.000Z'], CAIRO)).toEqual({
      '2026-12-03': 1,
    })
  })
})

describe('the whole calendar', () => {
  const now = new Date('2026-12-03T08:15:00.000Z') // 10:15 Cairo

  it('lays out the range from the learner today and reports what the day holds', () => {
    const calendar = buildStudyCalendar({
      now,
      zone: CAIRO,
      days: 3,
      tasks: [
        task({ id: 1, due: '2026-12-03T08:00:00.000Z', estimateMs: 60 * 60_000 }),
        task({ id: 2, due: '2026-12-03T08:30:00.000Z', estimateMs: 60 * 60_000 }),
        task({ id: 3, due: '2026-12-02T08:00:00.000Z' }),
        task({ id: 4, due: '2026-12-03', dueWithTime: false }),
      ],
      dueAt: ['2026-12-03T08:00:00.000Z', '2026-12-04T06:00:00.000Z', '2026-12-02T23:30:00.000Z'],
    })

    expect(calendar.today).toBe('2026-12-03')
    expect(calendar.nowMinute).toBe(10 * 60 + 15)
    expect(calendar.days.map((d) => d.day)).toEqual(['2026-12-03', '2026-12-04', '2026-12-05'])
    expect(calendar.days.map((d) => d.past)).toEqual([false, false, false])

    const today = calendar.days[0]!
    expect(today.sessions.map((s) => s.id)).toEqual(['task-1', 'task-2'])
    expect(today.overlaps).toEqual([{ day: '2026-12-03', a: 'task-1', b: 'task-2', minutes: 30 }])
    expect(today.plannedMinutes).toBe(90)
    expect(today.states).toEqual({ 'task-1': 'running', 'task-2': 'upcoming' })
    // 2026-12-02 23:30Z is 01:30 on the 3rd in Cairo, so it counts on the 3rd.
    expect(today.dueCount).toBe(2)
    expect(calendar.totals.dueToday).toBe(2)
    expect(calendar.totals.dueInRange).toBe(3)
    expect(calendar.totals.overlaps).toBe(1)
  })

  it('flags a past day and the session it lost', () => {
    const calendar = buildStudyCalendar({
      now,
      zone: CAIRO,
      from: '2026-12-02',
      days: 3,
      tasks: [task({ id: 1, due: '2026-12-02T08:00:00.000Z' })],
    })
    const [yesterday, today] = calendar.days
    expect(yesterday!.day).toBe('2026-12-02')
    expect(yesterday!.past).toBe(true)
    expect(yesterday!.missedCount).toBe(1)
    expect(yesterday!.states).toEqual({ 'task-1': 'missed' })
    expect(today!.past).toBe(false)
    expect(calendar.totals.missed).toBe(1)
    expect(daysLate(yesterday!.day, calendar.today)).toBe(1)
  })

  it('is the same calendar whatever order the rows arrive in', () => {
    const tasks = [
      task({ id: 1 }),
      task({ id: 2, due: '2026-12-03T09:00:00.000Z' }),
      task({ id: 3, due: '2026-12-05T09:00:00.000Z' }),
    ]
    const a = buildStudyCalendar({
      now,
      zone: CAIRO,
      days: 5,
      tasks,
      dueAt: ['2026-12-03T08:00:00.000Z'],
    })
    const b = buildStudyCalendar({
      now,
      zone: CAIRO,
      days: 5,
      tasks: [...tasks].reverse(),
      dueAt: ['2026-12-03T08:00:00.000Z'],
    })
    expect(a).toEqual(b)
  })

  it('refuses a day count outside the range', () => {
    expect(() => buildStudyCalendar({ now, zone: CAIRO, days: 0, tasks: [] })).toThrow(RangeError)
    expect(() => buildStudyCalendar({ now, zone: CAIRO, days: 500, tasks: [] })).toThrow(RangeError)
  })

  it('shows no sessions for date-only tasks, which stay day blocks', () => {
    const calendar = buildStudyCalendar({
      now,
      zone: CAIRO,
      days: 2,
      tasks: [task({ id: 1, due: '2026-12-03', dueWithTime: false })],
    })
    expect(calendar.totals.sessions).toBe(0)
  })
})

describe('sessions from a list of tasks', () => {
  it('sorts by day, then start, then id', () => {
    const sessions = sessionsFromTasks(
      [
        task({ id: 3, due: '2026-12-04T08:00:00.000Z' }),
        task({ id: 2, due: '2026-12-03T09:00:00.000Z' }),
        task({ id: 1, due: '2026-12-03T09:00:00.000Z' }),
      ],
      CAIRO,
    )
    expect(sessions.map((s) => s.id)).toEqual(['task-1', 'task-2', 'task-3'])
  })
})

describe('the day a task sits on', () => {
  it('keeps a date-only due on the day the learner picked', () => {
    expect(taskDayKey(task({ due: '2026-12-03', dueWithTime: false }), CAIRO, 4)).toBe('2026-12-03')
  })

  it('buckets a timed due by the study day', () => {
    // 00:00Z is 02:00 in Cairo: the 2nd with a 04:00 boundary, the 3rd without one.
    expect(taskDayKey(task({ due: '2026-12-03T00:00:00.000Z' }), CAIRO, 4)).toBe('2026-12-02')
    expect(taskDayKey(task({ due: '2026-12-03T00:00:00.000Z' }), CAIRO, 0)).toBe('2026-12-03')
  })

  it('falls back to the deadline when there is no due value', () => {
    expect(taskDayKey(task({ due: null, deadline: '2026-12-09' }), CAIRO)).toBe('2026-12-09')
    expect(taskDayKey(task({ due: null, deadline: null }), CAIRO)).toBeNull()
  })

  it('refuses a timed due it cannot read', () => {
    expect(taskDayKey(task({ due: 'tomorrow' }), CAIRO)).toBeNull()
  })
})

describe('moving a session out of an overlap', () => {
  const session = (over: Partial<TimedSession> = {}): TimedSession => ({
    id: 'task-2',
    taskId: 2,
    title: 'Task 2',
    day: '2026-12-03',
    startMinute: 600,
    endMinute: 660,
    minutes: 60,
    trackedMinutes: 0,
    ...over,
  })

  it('keeps the wall time and takes the next day', () => {
    expect(moveSessionToNextDay(session(), CAIRO)).toEqual({
      due: '2026-12-04T08:00:00.000Z',
      day: '2026-12-04',
      timeMinute: 600,
    })
  })

  it('reads the wall time from the day-start hour', () => {
    // Minute 1320 of the 2nd with a 04:00 boundary is 02:00 on the 3rd.
    expect(
      moveSessionToNextDay(session({ day: '2026-12-02', startMinute: 1320 }), CAIRO, 4),
    ).toEqual({
      due: '2026-12-03T00:00:00.000Z',
      day: '2026-12-03',
      timeMinute: 120,
    })
  })

  it('keeps 10:00 across a daylight change instead of keeping the offset', () => {
    // US daylight time starts on 2026-03-08: 10:00 local is 15:00Z before and 14:00Z after.
    const moved = moveSessionToNextDay(
      session({ day: '2026-03-07', startMinute: 600 }),
      'America/New_York',
    )
    expect(moved.day).toBe('2026-03-08')
    expect(moved.timeMinute).toBe(600)
    expect(moved.due).toBe('2026-03-08T14:00:00.000Z')
  })

  it('crosses a year boundary', () => {
    expect(moveSessionToNextDay(session({ day: '2026-12-31' }), CAIRO).day).toBe('2027-01-01')
  })

  it('refuses a session whose day cannot be read', () => {
    expect(() => moveSessionToNextDay(session({ day: '2026-02-30' }), CAIRO)).toThrow(RangeError)
  })
})
