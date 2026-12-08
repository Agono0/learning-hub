import { describe, expect, it } from 'vitest'
import {
  rescheduleOnConflict,
  rescheduleOnEarlyFinish,
  undoReschedule,
  freeGapsBetween,
  type DayWindow,
  type PlanBlockRow,
} from '../src/planner/reschedule'

const date = '2026-12-02'
const win = (over: Partial<DayWindow> = {}): DayWindow => ({
  date,
  startMinute: 9 * 60,
  endMinute: 17 * 60,
  busy: [],
  ...over,
})
const blk = (
  id: string,
  s: number,
  e: number,
  pinned = false,
  taskId = Number(id.replace(/\D/g, '')) || 1,
): PlanBlockRow => ({
  id,
  taskId,
  date,
  startMinute: s,
  endMinute: e,
  pinned,
})
const noOverlap = (bs: PlanBlockRow[]) => {
  const s = [...bs].sort((a, b) => a.startMinute - b.startMinute)
  return s.every((b, i) => i === 0 || b.startMinute >= s[i - 1]!.endMinute)
}

describe('PLN-112 conflict', () => {
  it('moves the overlapped block to the next free time', () => {
    const blocks = [blk('a1', 600, 660), blk('b2', 660, 720)]
    // the learner drags a1 onto 11:00-12:00
    const moved = [blk('a1', 660, 720), blk('b2', 660, 720)]
    const r = rescheduleOnConflict(moved, 'a1', win())
    expect(blocks.length).toBe(2)
    expect(r.moved).toHaveLength(1)
    expect(r.moved[0]!.id).toBe('b2')
    expect(r.blocks.find((b) => b.id === 'b2')).toMatchObject({ startMinute: 720, endMinute: 780 })
    expect(noOverlap(r.blocks)).toBe(true)
    expect(r.summary[0]).toMatchObject({ key: 'planner.reschedule.moved' })
  })

  it('never moves a meeting or a pinned block', () => {
    const r = rescheduleOnConflict(
      [blk('a1', 600, 660), blk('b2', 630, 690), blk('c3', 690, 750, true)],
      'a1',
      win({ busy: [{ startMinute: 660, endMinute: 700 }] }),
    )
    const b2 = r.blocks.find((b) => b.id === 'b2')!
    expect(b2.startMinute).toBeGreaterThanOrEqual(750)
    expect(r.blocks.find((b) => b.id === 'c3')).toMatchObject({ startMinute: 690, endMinute: 750 })
    expect(noOverlap(r.blocks)).toBe(true)
  })

  it('does nothing when the learner pinned the moved block', () => {
    const r = rescheduleOnConflict([blk('a1', 600, 660, true), blk('b2', 600, 660)], 'a1', win())
    expect(r.moved).toEqual([])
    expect(r.skippedReason).toMatch(/pinned/)
  })

  it('splits a block over two gaps when it must', () => {
    const r = rescheduleOnConflict(
      [blk('a1', 600, 720), blk('b2', 600, 720)],
      'a1',
      win({ busy: [{ startMinute: 780, endMinute: 840 }], endMinute: 900 }),
    )
    // after 12:00 gap 720-780 (60) then 840-900 (60): b2 is 120 minutes, so it fits as two pieces
    const pieces = r.blocks.filter((b) => b.id.startsWith('b2'))
    expect(pieces).toHaveLength(2)
    expect(pieces.reduce((n, b) => n + b.endMinute - b.startMinute, 0)).toBe(120)
    expect(r.unscheduled).toEqual([])
    expect(noOverlap(r.blocks)).toBe(true)
  })

  it('leaves a block that cannot fit on the task list, not deleted', () => {
    const r = rescheduleOnConflict(
      [blk('a1', 960, 1020), blk('b2', 960, 1020)],
      'a1',
      win({ endMinute: 1020 }),
    )
    expect(r.unscheduled).toEqual([{ id: 'b2', taskId: 2, minutes: 60 }])
    expect(r.blocks.map((b) => b.id)).toEqual(['a1'])
  })

  it('keeps unaffected blocks where they are', () => {
    const r = rescheduleOnConflict(
      [blk('a1', 600, 660), blk('b2', 600, 660), blk('c3', 800, 860)],
      'a1',
      win(),
    )
    expect(r.blocks.find((b) => b.id === 'c3')).toMatchObject({ startMinute: 800 })
  })

  it('respects the settings, the modifier key and past days', () => {
    const blocks = [blk('a1', 600, 660), blk('b2', 600, 660)]
    expect(rescheduleOnConflict(blocks, 'a1', win(), { onConflict: false }).skippedReason).toMatch(
      /off/,
    )
    expect(rescheduleOnConflict(blocks, 'a1', win(), { skipOnce: true }).skippedReason).toMatch(
      /once/,
    )
    expect(rescheduleOnConflict(blocks, 'a1', win({ past: true })).skippedReason).toMatch(/Past/)
  })

  it('does not place before the current time today', () => {
    const r = rescheduleOnConflict(
      [blk('a1', 600, 660), blk('b2', 600, 660)],
      'a1',
      win({ notBeforeMinute: 800 }),
    )
    expect(r.blocks.find((b) => b.id === 'b2')!.startMinute).toBeGreaterThanOrEqual(800)
  })

  it('undo restores the other blocks and keeps the learner move', () => {
    const start = [blk('a1', 660, 720), blk('b2', 660, 720)]
    const r = rescheduleOnConflict(start, 'a1', win())
    const back = undoReschedule(r.blocks, r.undo!)
    expect(back.find((b) => b.id === 'a1')).toMatchObject({ startMinute: 660, endMinute: 720 })
    expect(back.find((b) => b.id === 'b2')).toMatchObject({ startMinute: 660, endMinute: 720 })
    expect(back).toHaveLength(2)
  })

  it('undo removes the pieces a split created', () => {
    const r = rescheduleOnConflict(
      [blk('a1', 600, 720), blk('b2', 600, 720)],
      'a1',
      win({ busy: [{ startMinute: 780, endMinute: 840 }], endMinute: 900 }),
    )
    const back = undoReschedule(r.blocks, r.undo!)
    expect(back.map((b) => b.id).sort()).toEqual(['a1', 'b2'])
  })
})

describe('PLN-112 early finish', () => {
  it('pulls back-to-back blocks forward and stops at a 30 minute gap', () => {
    const blocks = [
      blk('a1', 540, 600),
      blk('b2', 600, 660),
      blk('c3', 660, 720),
      blk('d4', 760, 820),
    ]
    const r = rescheduleOnEarlyFinish(blocks, 'a1', 570, win())
    expect(r.blocks.find((b) => b.id === 'b2')).toMatchObject({ startMinute: 570 })
    expect(r.blocks.find((b) => b.id === 'c3')).toMatchObject({ startMinute: 630 })
    expect(r.blocks.find((b) => b.id === 'd4')).toMatchObject({ startMinute: 760 })
    expect(noOverlap(r.blocks)).toBe(true)
  })

  it('stops at a pinned block and at a meeting', () => {
    const r1 = rescheduleOnEarlyFinish(
      [blk('a1', 540, 600), blk('b2', 600, 660, true)],
      'a1',
      570,
      win(),
    )
    expect(r1.moved).toEqual([])
    const r2 = rescheduleOnEarlyFinish(
      [blk('a1', 540, 600), blk('b2', 600, 660)],
      'a1',
      570,
      win({ busy: [{ startMinute: 570, endMinute: 590 }] }),
    )
    expect(r2.moved).toEqual([])
  })

  it('undo puts the pulled blocks back', () => {
    const blocks = [blk('a1', 540, 600), blk('b2', 600, 660)]
    const r = rescheduleOnEarlyFinish(blocks, 'a1', 570, win())
    expect(r.moved).toHaveLength(1)
    const back = undoReschedule(r.blocks, r.undo!)
    expect(back.find((b) => b.id === 'b2')).toMatchObject({ startMinute: 600 })
  })

  it('does nothing when the setting is off', () => {
    const r = rescheduleOnEarlyFinish(
      [blk('a1', 540, 600), blk('b2', 600, 660)],
      'a1',
      570,
      win(),
      { onEarlyFinish: false },
    )
    expect(r.moved).toEqual([])
  })
})

describe('free gaps', () => {
  it('lists the gaps between occupied intervals', () => {
    expect(
      freeGapsBetween(0, 100, [
        { startMinute: 10, endMinute: 20 },
        { startMinute: 15, endMinute: 30 },
        { startMinute: 90, endMinute: 120 },
      ]),
    ).toEqual([
      { startMinute: 0, endMinute: 10 },
      { startMinute: 30, endMinute: 90 },
    ])
  })
})
