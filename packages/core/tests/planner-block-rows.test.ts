import { describe, expect, it } from 'vitest'
import {
  blockGeometryId,
  rowsToStored,
  storedToRows,
  type PlanStoredBlock,
} from '../src/planner/block-rows'
import { rescheduleOnConflict, undoReschedule } from '../src/planner/reschedule'

const date = '2026-12-02'
const stored = (s: number, e: number, courseId: number | null, label: string): PlanStoredBlock => ({
  date,
  startMinute: s,
  endMinute: e,
  minutes: e - s,
  courseId,
  label,
  source: 'study-plan',
})

describe('stored blocks and reschedule rows', () => {
  it('uses geometry as the id and keeps the course as the task', () => {
    const { rows } = storedToRows([stored(600, 660, 7, 'Stats')])
    expect(rows[0]).toMatchObject({ id: '600-660', taskId: 7, pinned: false })
    expect(blockGeometryId({ startMinute: 1, endMinute: 2 })).toBe('1-2')
  })

  it('can pin blocks by id', () => {
    expect(storedToRows([stored(600, 660, 7, 'S')], new Set(['600-660'])).rows[0]!.pinned).toBe(
      true,
    )
  })

  it('round-trips a conflict move and keeps labels, including split pieces', () => {
    const stats = stored(600, 720, 7, 'Stats')
    const algebra = stored(660, 780, 8, 'Algebra')
    // The learner drags Stats onto 660-780, exactly over Algebra: the moved block gets a fixed id.
    const movedStats = { ...stats, startMinute: 660, endMinute: 780 }
    const { rows, meta } = storedToRows(
      [movedStats, algebra],
      new Set(),
      new Map([[movedStats, 'moved']]),
    )
    const r = rescheduleOnConflict(rows, 'moved', {
      date,
      startMinute: 540,
      endMinute: 900,
      busy: [{ startMinute: 780, endMinute: 840 }],
    })
    const out = rowsToStored(r.blocks, meta)
    expect(out.orphans).toEqual([])
    expect(out.blocks.every((b) => b.label.length > 0)).toBe(true)
    expect(out.blocks.filter((b) => b.courseId === 8).reduce((n, b) => n + b.minutes, 0)).toBe(60)
    // Only 60 free minutes remain after the move; the other 60 stay on the task list, not deleted.
    expect(r.unscheduled).toEqual([{ id: '660-780', taskId: 8, minutes: 60 }])
    expect(out.blocks.filter((b) => b.courseId === 7)).toHaveLength(1)
    expect(out.blocks.every((b, i, a2) => i === 0 || b.startMinute >= a2[i - 1]!.endMinute)).toBe(
      true,
    )
  })

  it('undo does not drop the learner block when it now sits on a restored geometry', () => {
    const rows = storedToRows([stored(660, 720, 7, 'A')]).rows.concat([
      { id: 'b', taskId: 8, date, startMinute: 660, endMinute: 720, pinned: false },
    ])
    const r = rescheduleOnConflict(rows, '660-720', {
      date,
      startMinute: 540,
      endMinute: 900,
      busy: [],
    })
    expect(r.moved).toHaveLength(1)
    const back = undoReschedule(r.blocks, r.undo!)
    expect(back).toHaveLength(2)
    expect(back.filter((b) => b.startMinute === 660)).toHaveLength(2)
  })

  it('reports a row with no metadata as an orphan instead of inventing a label', () => {
    const out = rowsToStored(
      [{ id: 'x', taskId: 99, date, startMinute: 600, endMinute: 660, pinned: false }],
      new Map([['600-660', stored(600, 660, 7, 'S')]]),
    )
    expect(out.blocks).toEqual([])
    expect(out.orphans).toEqual(['x'])
  })
})
