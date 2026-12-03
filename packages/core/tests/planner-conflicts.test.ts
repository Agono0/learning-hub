/** Calendar conflicts for the plan (AMB-505). */
import { describe, expect, it } from 'vitest'
import {
  MIN_CONFLICT_MINUTES,
  busyForDay,
  busyFromAcademicPeriods,
  degradedPlan,
  detectPlanConflicts,
  nextFreeSlot,
  resolveConflicts,
  planWeekdayOf,
  type CalendarEvent,
  type PlannerBlock,
} from '../src/planner/conflicts'

const at = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

// 2026-12-02 is a Wednesday (weekday 3).
const WEDNESDAY = '2026-12-02'

describe('busy periods for a day', () => {
  it('reads a weekly event as the occurrence that falls on this weekday', () => {
    const event: CalendarEvent = {
      id: 'e1',
      calendarId: 'work',
      startMinute: at('10:00'),
      endMinute: at('11:00'),
      weekdays: [3],
      title: 'Standup',
    }
    expect(planWeekdayOf(WEDNESDAY)).toBe(3)
    expect(busyForDay([event], WEDNESDAY, ['work'])).toEqual([
      { calendarId: 'work', startMinute: 600, endMinute: 660, title: 'Standup', allDay: false },
    ])
    expect(busyForDay([event], '2026-12-03', ['work'])).toEqual([])
  })

  it('drops the title of a calendar the learner hid but keeps the busy time', () => {
    const event: CalendarEvent = {
      id: 'e2',
      calendarId: 'private',
      startMinute: at('09:00'),
      endMinute: at('10:00'),
      date: WEDNESDAY,
      title: 'Dentist',
    }
    const [period] = busyForDay([event], WEDNESDAY, [])
    expect(period.title).toBeNull()
    expect(period.startMinute).toBe(540)
  })

  it('blocks the whole day only for an all-day event that is busy', () => {
    const allDay: CalendarEvent = {
      id: 'e3',
      calendarId: 'work',
      startMinute: 0,
      endMinute: 0,
      date: WEDNESDAY,
      allDay: true,
    }
    expect(busyForDay([allDay], WEDNESDAY)[0].endMinute).toBe(1440)
    const free: CalendarEvent = { ...allDay, id: 'e4', busy: false }
    expect(busyForDay([free], WEDNESDAY)).toEqual([])
  })
})

describe('conflict detection', () => {
  const busy = [
    {
      calendarId: 'work',
      startMinute: at('10:00'),
      endMinute: at('11:00'),
      title: null,
      allDay: false,
    },
  ]

  it('ignores an overlap of five minutes and counts one of six', () => {
    expect(MIN_CONFLICT_MINUTES).toBe(5)
    const touching: PlannerBlock[] = [
      { id: 'b1', startMinute: at('10:55'), endMinute: at('11:30') },
    ]
    expect(detectPlanConflicts(touching, busy)).toEqual([])
    const overlapping: PlannerBlock[] = [
      { id: 'b2', startMinute: at('10:54'), endMinute: at('11:30') },
    ]
    expect(detectPlanConflicts(overlapping, busy)).toHaveLength(1)
  })

  it('reports each block once, with its worst overlap', () => {
    const twoMeetings = [
      {
        calendarId: 'a',
        startMinute: at('10:00'),
        endMinute: at('10:30'),
        title: null,
        allDay: false,
      },
      {
        calendarId: 'b',
        startMinute: at('10:30'),
        endMinute: at('11:00'),
        title: null,
        allDay: false,
      },
    ]
    const conflicts = detectPlanConflicts(
      [{ id: 'block', startMinute: at('10:00'), endMinute: at('11:00') }],
      twoMeetings,
    )
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].overlapMinutes).toBe(30)
  })
})

describe('moving a conflicting block', () => {
  const busy = [
    {
      calendarId: 'work',
      startMinute: at('10:00'),
      endMinute: at('11:00'),
      title: null,
      allDay: false,
    },
  ]

  it('finds the next free slot after the busy time', () => {
    const slot = nextFreeSlot({ id: 'b', startMinute: at('10:15'), endMinute: at('10:45') }, busy, {
      dayStartMinute: at('08:00'),
      dayEndMinute: at('18:00'),
    })
    expect(slot).toEqual({ startMinute: at('11:00'), endMinute: at('11:30') })
  })

  it('returns null when the rest of the day cannot hold the block', () => {
    const slot = nextFreeSlot({ id: 'b', startMinute: at('10:15'), endMinute: at('10:45') }, busy, {
      dayStartMinute: at('08:00'),
      dayEndMinute: at('10:30'),
    })
    expect(slot).toBeNull()
  })

  it('moves only the conflicting blocks and names each move', () => {
    const blocks: PlannerBlock[] = [
      { id: 'free', startMinute: at('08:00'), endMinute: at('08:30') },
      { id: 'clash', startMinute: at('10:15'), endMinute: at('10:45') },
    ]
    const result = resolveConflicts(blocks, busy, {
      dayStartMinute: at('08:00'),
      dayEndMinute: at('18:00'),
    })
    expect(result.placements.find((p) => p.id === 'free')).toEqual(blocks[0])
    expect(result.placements.find((p) => p.id === 'clash')).toEqual({
      id: 'clash',
      startMinute: at('11:00'),
      endMinute: at('11:30'),
    })
    expect(result.moved).toEqual([
      { id: 'clash', fromStartMinute: at('10:15'), toStartMinute: at('11:00'), overlapMinutes: 30 },
    ])
    expect(result.unresolved).toEqual([])
  })

  it('keeps a block it cannot move and names it instead of dropping it', () => {
    const blocks: PlannerBlock[] = [
      { id: 'clash', startMinute: at('10:15'), endMinute: at('10:45') },
    ]
    const result = resolveConflicts(blocks, busy, {
      dayStartMinute: at('08:00'),
      dayEndMinute: at('10:30'),
    })
    expect(result.unresolved).toEqual(['clash'])
    expect(result.placements).toEqual(blocks)
  })
})

describe('a failed calendar read', () => {
  it('leaves the plan as it was and asks for a banner', () => {
    const blocks: PlannerBlock[] = [{ id: 'a', startMinute: 540, endMinute: 600 }]
    expect(degradedPlan(blocks)).toEqual({ placements: blocks, banner: 'calendar-unavailable' })
  })
})

describe('busy time from the academic calendar', () => {
  const periods = [
    { calendarId: 7, name: 'Midterms', startDate: '2026-12-01', endDate: '2026-12-03' },
    { calendarId: 7, name: 'Winter break', startDate: '2026-12-20', endDate: '2027-01-05' },
  ]

  it('turns each day of a period inside the range into an all-day busy day, keeping its name', () => {
    const busy = busyFromAcademicPeriods(periods, '2026-12-01', '2026-12-05')
    expect(busy.map((b) => b.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(busy[0]).toEqual({
      calendarId: 'academic:7',
      startMinute: 0,
      endMinute: 1440,
      title: 'Midterms',
      allDay: true,
      date: '2026-12-01',
    })
  })

  it('clamps a period that starts before the range to the first asked day', () => {
    const busy = busyFromAcademicPeriods(periods, '2026-12-28', '2026-12-30')
    expect(busy.map((b) => b.date)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30'])
  })

  it('ignores a period that does not touch the range', () => {
    expect(busyFromAcademicPeriods(periods, '2026-11-01', '2026-11-30')).toEqual([])
  })

  it('is deterministic for the same input', () => {
    expect(busyFromAcademicPeriods(periods, '2026-12-01', '2026-12-05')).toEqual(
      busyFromAcademicPeriods(periods, '2026-12-01', '2026-12-05'),
    )
  })
})
