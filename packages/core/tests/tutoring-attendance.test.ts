import { describe, expect, it } from 'vitest'
import {
  CANCEL_NOTICE_MS,
  JOIN_CLOSES_AFTER_MS,
  JOIN_OPENS_BEFORE_MS,
  LATE_AFTER_MS,
  attendanceOf,
  joinWindow,
  judgeCancel,
  judgeCounter,
  judgeJoin,
  outcomeOf,
  slotsLeft,
  validWeeklyCap,
  weekStartUtc,
} from '../src/tutoring/attendance'

const START = Date.UTC(2026, 11, 3, 10, 0)
const END = START + 45 * 60_000

describe('join window', () => {
  it('opens 10 minutes before the start and closes 15 minutes after the end', () => {
    expect(joinWindow(START, END)).toEqual({
      opensAt: START - JOIN_OPENS_BEFORE_MS,
      closesAt: END + JOIN_CLOSES_AFTER_MS,
    })
  })

  it('refuses a join outside the window and names the window', () => {
    const early = judgeJoin(START, END, START - JOIN_OPENS_BEFORE_MS - 1)
    expect(early).toMatchObject({ ok: false, reason: 'too_early' })
    const late = judgeJoin(START, END, END + JOIN_CLOSES_AFTER_MS + 1)
    expect(late).toMatchObject({
      ok: false,
      reason: 'closed',
      closesAt: END + JOIN_CLOSES_AFTER_MS,
    })
  })

  it('accepts a join at both edges and marks late joins', () => {
    expect(judgeJoin(START, END, START - JOIN_OPENS_BEFORE_MS)).toEqual({ ok: true, late: false })
    expect(judgeJoin(START, END, START + LATE_AFTER_MS)).toEqual({ ok: true, late: false })
    expect(judgeJoin(START, END, START + LATE_AFTER_MS + 1)).toEqual({ ok: true, late: true })
    expect(judgeJoin(START, END, END + JOIN_CLOSES_AFTER_MS)).toMatchObject({ ok: true })
  })
})

describe('attendance and outcome', () => {
  it('reads from real joins and stays pending until the room closes', () => {
    expect(attendanceOf(START, START, END, START)).toBe('joined')
    expect(attendanceOf(START + LATE_AFTER_MS + 1, START, END, END)).toBe('late')
    expect(attendanceOf(null, START, END, END)).toBe('pending')
    expect(attendanceOf(null, START, END, END + JOIN_CLOSES_AFTER_MS + 1)).toBe('absent')
  })

  it('records a no-show for the side that stayed away, and held when both came', () => {
    expect(outcomeOf('joined', 'absent', false)).toBe('learner_no_show')
    expect(outcomeOf('absent', 'late', false)).toBe('tutor_no_show')
    expect(outcomeOf('absent', 'absent', false)).toBe('both_absent')
    expect(outcomeOf('joined', 'late', false)).toBe('held')
    expect(outcomeOf('joined', 'pending', false)).toBe('pending')
  })

  it('lets a cancellation win over any attendance', () => {
    expect(outcomeOf('absent', 'absent', true)).toBe('cancelled')
  })
})

describe('cancellation', () => {
  it('is on time with a day of notice, late with less, refused once started', () => {
    expect(judgeCancel(START, START - CANCEL_NOTICE_MS)).toEqual({ ok: true, kind: 'on_time' })
    expect(judgeCancel(START, START - CANCEL_NOTICE_MS + 1)).toEqual({ ok: true, kind: 'late' })
    expect(judgeCancel(START, START)).toEqual({ ok: false, reason: 'already_started' })
  })
})

describe('counter-proposals', () => {
  const now = START - 86_400_000
  it('alternates sides and ends the request on the second counter in a row', () => {
    expect(judgeCounter([], 'tutor', START, 45, now)).toEqual({ ok: true, endsRequest: false })
    expect(judgeCounter([{ by: 'tutor' }], 'tutor', START, 45, now)).toEqual({
      ok: false,
      reason: 'same_side',
    })
    expect(judgeCounter([{ by: 'tutor' }], 'learner', START, 45, now)).toEqual({
      ok: true,
      endsRequest: true,
    })
    expect(judgeCounter([{ by: 'tutor' }, { by: 'learner' }], 'tutor', START, 45, now)).toEqual({
      ok: false,
      reason: 'limit',
    })
  })

  it('refuses a length outside 30, 45 and 60 and a time in the past', () => {
    expect(judgeCounter([], 'tutor', START, 50, now)).toEqual({ ok: false, reason: 'bad_minutes' })
    expect(judgeCounter([], 'tutor', now - 1, 30, now)).toEqual({ ok: false, reason: 'bad_time' })
  })
})

describe('weekly cap', () => {
  it('counts weeks from Monday 00:00 UTC', () => {
    expect(weekStartUtc(Date.UTC(2026, 11, 6, 23, 59))).toBe(Date.UTC(2026, 10, 30))
    expect(weekStartUtc(Date.UTC(2026, 11, 7, 0, 0))).toBe(Date.UTC(2026, 11, 7))
  })

  it('accepts whole numbers from 1 to 50 and reports slots left', () => {
    expect(validWeeklyCap(0)).toBe(false)
    expect(validWeeklyCap(1.5)).toBe(false)
    expect(validWeeklyCap(51)).toBe(false)
    expect(validWeeklyCap(3)).toBe(true)
    expect(slotsLeft(null, 9)).toBeNull()
    expect(slotsLeft(3, 1)).toBe(2)
    expect(slotsLeft(3, 5)).toBe(0)
  })
})
