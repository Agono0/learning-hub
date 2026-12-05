import { describe, expect, it } from 'vitest'
import {
  OVERCOMMIT_ACTIONS,
  OVERCOMMIT_HORIZON_DAYS,
  findNextDayWithRoom,
  freeMinutesOf,
  overcommitChoice,
  overcommitDialog,
  type OvercommitInput,
} from '../src/index'
import type { DayCapacity } from '../src/index'

const day = (date: string, over: Partial<DayCapacity> = {}): DayCapacity => ({
  date,
  weekday: new Date(`${date}T00:00:00Z`).getUTCDay(),
  startMinute: 9 * 60,
  endMinute: 17 * 60,
  ...over,
})

const input = (over: Partial<OvercommitInput> = {}): OvercommitInput => ({
  today: day('2026-12-01', { startMinute: 540, endMinute: 600 }),
  minutes: 90,
  upcoming: [day('2026-12-02'), day('2026-12-03')],
  ...over,
})

describe('overcommitted day (PLN-111)', () => {
  it('opens with four actions when today has no gap', () => {
    const d = overcommitDialog(input())
    expect(d.overcommitted).toBe(true)
    expect(d.freeMinutes).toBe(60)
    expect(d.needMinutes).toBe(90)
    expect(d.actions).toEqual([...OVERCOMMIT_ACTIONS])
    expect(d.actions).toHaveLength(4)
    expect(d.reason).toContain('90 minutes')
    expect(d.reason).toContain('30 minutes over')
  })

  it('stays closed when the task fits', () => {
    expect(overcommitDialog(input({ minutes: 30 })).overcommitted).toBe(false)
  })

  it('counts free minutes after busy time and the earliest usable minute', () => {
    const d = day('2026-12-01', {
      startMinute: 540,
      endMinute: 720,
      notBeforeMinute: 600,
      busy: [{ startMinute: 630, endMinute: 660 }],
    })
    expect(freeMinutesOf(d)).toBe(90)
  })

  it('finds the first later day with room and says which one', () => {
    const room = findNextDayWithRoom(input())
    expect(room.date).toBe('2026-12-02')
    expect(room.searchedDays).toBe(1)
    expect(room.hitHorizon).toBe(false)
    expect(room.message).toContain('2026-12-02')
  })

  it('stops the next-day search at the 31 day limit and says so', () => {
    const full = Array.from({ length: 40 }, (_, i) =>
      day(`2027-01-${String(i + 1).padStart(2, '0')}`, { startMinute: 540, endMinute: 560 }),
    )
    const room = findNextDayWithRoom(input({ upcoming: full, minutes: 120 }))
    expect(room.date).toBeNull()
    expect(room.searchedDays).toBe(OVERCOMMIT_HORIZON_DAYS)
    expect(room.hitHorizon).toBe(true)
    expect(room.message).toContain('next 31 days')
  })

  it('says how many days it looked at when the list runs out first', () => {
    const room = findNextDayWithRoom(
      input({ upcoming: [day('2026-12-02', { startMinute: 540, endMinute: 550 })], minutes: 120 }),
    )
    expect(room.date).toBeNull()
    expect(room.hitHorizon).toBe(false)
    expect(room.message).toContain('Checked the next 1 day after today')
  })

  it('marks a schedule-anyway block as outside study hours', () => {
    const c = overcommitChoice('schedule-anyway', input())
    expect(c.date).toBe('2026-12-01')
    expect(c.outsideHours).toBe(true)
    expect(c.clearsBlock).toBe(false)
  })

  it('defers to tomorrow with no block', () => {
    const c = overcommitChoice('defer', input())
    expect(c.date).toBe('2026-12-02')
    expect(c.clearsBlock).toBe(true)
    expect(c.keepsTask).toBe(true)
  })

  it('leaves the task unchanged on cancel', () => {
    const c = overcommitChoice('cancel', input())
    expect(c.date).toBeNull()
    expect(c.outsideHours).toBe(false)
    expect(c.clearsBlock).toBe(true)
    expect(c.keepsTask).toBe(true)
    expect(c.message).toContain('stays as it is')
  })

  it('places no block on next-day when no day has room', () => {
    const c = overcommitChoice(
      'next-day',
      input({ upcoming: [day('2026-12-02', { startMinute: 540, endMinute: 550 })], minutes: 120 }),
    )
    expect(c.date).toBeNull()
    expect(c.clearsBlock).toBe(true)
    expect(c.message).toContain('Checked the next 1 day after today')
  })
})
