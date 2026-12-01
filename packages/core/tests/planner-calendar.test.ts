import { describe, expect, it } from 'vitest'
import {
  CONFLICT_MIN_OVERLAP_MINUTES,
  allDayBlocksDay,
  conflictsFor,
  nextFreeSlot,
  replanAroundBusy,
  type BusyPeriod,
  type PlannedBlock,
} from '../src/planner/calendar.js'

const at = (hour: number, minute = 0) => hour * 60 + minute

const busy = (
  startMinute: number,
  endMinute: number,
  extra: Partial<BusyPeriod> = {},
): BusyPeriod => ({
  startMinute,
  endMinute,
  busy: true,
  ...extra,
})

const block = (
  id: string,
  startMinute: number,
  minutes: number,
  extra: Partial<PlannedBlock> = {},
): PlannedBlock => ({
  id,
  startMinute,
  minutes,
  ...extra,
})

describe('conflictsFor (AMB-505 rules 2 and 6)', () => {
  it('ignores an overlap of five minutes or less', () => {
    expect(CONFLICT_MIN_OVERLAP_MINUTES).toBe(5)
    expect(conflictsFor(block('a', at(9), 60), [busy(at(10) - 5, at(10))])).toBeNull()
  })

  it('counts an overlap longer than five minutes', () => {
    const conflict = conflictsFor(block('a', at(9), 60), [busy(at(9, 30), at(10, 30))])
    expect(conflict).not.toBeNull()
    expect(conflict!.blockId).toBe('a')
    expect(conflict!.overlapMinutes).toBe(30)
  })

  it('adds up several periods', () => {
    const conflict = conflictsFor(block('a', at(9), 120), [
      busy(at(9), at(9, 20)),
      busy(at(10), at(10, 20)),
    ])
    expect(conflict!.overlapMinutes).toBe(40)
  })

  it('never conflicts with a period the calendar does not mark busy', () => {
    expect(conflictsFor(block('a', at(9), 60), [busy(at(9), at(10), { busy: false })])).toBeNull()
  })

  it('blocks the whole day for an all-day marker only when it is marked busy', () => {
    const allDay = busy(0, 1440, { allDay: true })
    expect(allDayBlocksDay([allDay])).toBe(true)
    expect(allDayBlocksDay([{ ...allDay, busy: false }])).toBe(false)
    expect(conflictsFor(block('a', at(9), 60), [allDay])!.overlapMinutes).toBe(60)
  })
})

describe('nextFreeSlot (AMB-505 rule 3)', () => {
  it('finds the first slot after the busy period that fits the whole block', () => {
    const next = nextFreeSlot(block('a', at(9), 60), [busy(at(9), at(10, 30))])
    expect(next).toBe(at(10, 30))
  })

  it('returns null rather than pushing work past the end of the day', () => {
    expect(nextFreeSlot(block('a', at(23), 60), [busy(at(23), at(24))])).toBeNull()
  })
})

describe('replanAroundBusy (AMB-505 rule 3)', () => {
  it('leaves a block that fits alone and lists nothing', () => {
    const result = replanAroundBusy([block('a', at(9), 60)], [busy(at(14), at(15))])
    expect(result.moved).toEqual([])
    expect(result.blocks.map((b) => b.startMinute)).toEqual([at(9)])
  })

  it('moves a conflicting block and lists the move', () => {
    const result = replanAroundBusy([block('a', at(9), 60)], [busy(at(9), at(10))])
    expect(result.moved).toEqual([{ id: 'a', from: at(9), to: at(10) }])
    expect(result.blocks[0].startMinute).toBe(at(10))
  })

  it('never moves a pinned block and reports the clash instead', () => {
    const result = replanAroundBusy(
      [block('a', at(9), 60, { pinned: true })],
      [busy(at(9), at(10))],
    )
    expect(result.blocks[0].startMinute).toBe(at(9))
    expect(result.unplaced).toEqual(['a'])
  })

  it('keeps two moved blocks from landing on each other', () => {
    const result = replanAroundBusy(
      [block('a', at(9), 60), block('b', at(9, 30), 60)],
      [busy(at(9), at(10))],
    )
    const starts = result.blocks.map((b) => b.startMinute)
    expect(new Set(starts).size).toBe(starts.length)
  })

  it('reports a block it cannot place at all', () => {
    const result = replanAroundBusy([block('a', at(23), 60)], [busy(at(23), at(24))], 24 * 60)
    expect(result.unplaced).toEqual(['a'])
  })
})
