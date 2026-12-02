/**
 * The per-block marks on today's plan (spec 08.05, AMB-505): what a block says happened to it, and the
 * order the day is listed in. Plain node test, no browser.
 */
import { describe, expect, it } from 'vitest'
import {
  blockMinutes,
  blocksInTimeOrder,
  conflictMarks,
  formatMinuteOfDay,
  marksFromConflicts,
} from '@/lib/planner-day-blocks'

describe('conflictMarks', () => {
  it('marks a moved block with where it came from and where it went', () => {
    const marks = conflictMarks([{ id: 'b1', fromStartMinute: 600, toStartMinute: 720, overlapMinutes: 30 }], [])
    expect(marks.b1).toEqual({
      blockId: 'b1',
      kind: 'moved',
      fromStartMinute: 600,
      toStartMinute: 720,
      overlapMinutes: 30,
    })
  })

  it('marks a block that could not be moved, and says nothing about the rest', () => {
    const marks = conflictMarks([], ['b2', 'b3'])
    expect(marks.b2).toEqual({ blockId: 'b2', kind: 'unresolved' })
    expect(marks.b3?.kind).toBe('unresolved')
    expect(marks.b1).toBeUndefined()
  })

  it('keeps a move when the same block is also listed as unresolved', () => {
    const marks = conflictMarks([{ id: 'b1', fromStartMinute: 600, toStartMinute: 660, overlapMinutes: 15 }], ['b1'])
    expect(marks.b1?.kind).toBe('moved')
  })

  it('returns no marks for a day with nothing to report', () => {
    expect(conflictMarks([], [])).toEqual({})
  })

  it('reads the same answer from raw conflicts', () => {
    const marks = marksFromConflicts(
      [
        {
          blockId: 'b9',
          busy: { calendarId: 'academic', startMinute: 540, endMinute: 600, title: null, allDay: false },
          overlapMinutes: 45,
        },
      ],
      [],
    )
    expect(marks.b9).toMatchObject({ kind: 'moved', overlapMinutes: 45 })
  })
})

describe('blocksInTimeOrder', () => {
  it('lists the day in the order it happens, not the order the rows came back', () => {
    const ordered = blocksInTimeOrder([
      { id: 'late', startMinute: 900, endMinute: 960 },
      { id: 'early', startMinute: 480, endMinute: 540 },
      { id: 'middle', startMinute: 660, endMinute: 720 },
    ])
    expect(ordered.map((block) => block.id)).toEqual(['early', 'middle', 'late'])
  })

  it('drops a block with no time rather than showing it at midnight', () => {
    const ordered = blocksInTimeOrder([
      { id: 'untimed', startMinute: Number.NaN, endMinute: Number.NaN },
      { id: 'timed', startMinute: 480, endMinute: 540 },
    ])
    expect(ordered.map((block) => block.id)).toEqual(['timed'])
  })

  it('breaks a tie on the shorter block first, then by id, so the order is stable', () => {
    const ordered = blocksInTimeOrder([
      { id: 'b', startMinute: 480, endMinute: 600 },
      { id: 'a', startMinute: 480, endMinute: 540 },
      { id: 'c', startMinute: 480, endMinute: 540 },
    ])
    expect(ordered.map((block) => block.id)).toEqual(['a', 'c', 'b'])
  })

  it('leaves the array it was given alone', () => {
    const input = [
      { id: 'late', startMinute: 900, endMinute: 960 },
      { id: 'early', startMinute: 480, endMinute: 540 },
    ]
    blocksInTimeOrder(input)
    expect(input.map((block) => block.id)).toEqual(['late', 'early'])
  })
})

describe('blockMinutes', () => {
  it('counts the minutes a block covers', () => {
    expect(blockMinutes({ startMinute: 540, endMinute: 600 })).toBe(60)
  })

  it('never reports negative minutes for a row whose end comes first', () => {
    expect(blockMinutes({ startMinute: 600, endMinute: 540 })).toBe(0)
  })
})

describe('formatMinuteOfDay', () => {
  it('reads a minute of the day as a 24-hour clock', () => {
    expect(formatMinuteOfDay(0)).toBe('00:00')
    expect(formatMinuteOfDay(540)).toBe('09:00')
    expect(formatMinuteOfDay(555)).toBe('09:15')
    expect(formatMinuteOfDay(1439)).toBe('23:59')
  })

  it('says 24:00 at the end of the day rather than rolling over to 00:00', () => {
    expect(formatMinuteOfDay(1440)).toBe('24:00')
    expect(formatMinuteOfDay(2000)).toBe('24:00')
  })

  it('never prints a negative or a NaN clock', () => {
    expect(formatMinuteOfDay(-30)).toBe('00:00')
    expect(formatMinuteOfDay(Number.NaN)).toBe('00:00')
  })
})
