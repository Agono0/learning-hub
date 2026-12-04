import { describe, expect, it } from 'vitest'
import {
  appendHistory,
  blockItemId,
  blocksToItems,
  entryToRow,
  historyFromRows,
  placeMoves,
  previewRebalance,
  type PlanStoredBlock,
} from '../src/planner'

const b = (date: string, start: number, end: number, courseId = 7): PlanStoredBlock => ({
  date,
  startMinute: start,
  endMinute: end,
  minutes: end - start,
  courseId,
  label: `C${courseId}`,
})
const win = { startMinute: 360, endMinute: 1380 }

describe('rebalance on stored blocks (PLN-182)', () => {
  it('only blocks from today on become items', () => {
    const items = blocksToItems(
      [b('2026-12-01', 540, 600), b('2026-12-02', 540, 600), b('2026-12-03', 540, 600)],
      '2026-12-02',
    )
    expect(items.map((i) => i.id)).toEqual(['2026-12-02@540', '2026-12-03@540'])
  })

  it('moves a block to the earliest gap that holds all of it, and keeps its label', () => {
    const blocks = [
      b('2026-12-02', 360, 420),
      b('2026-12-02', 420, 480, 8),
      b('2026-12-03', 360, 480, 9),
    ]
    const r = placeMoves(
      blocks,
      [{ id: blockItemId(blocks[0]!), from: '2026-12-02', to: '2026-12-03' }],
      win,
    )
    expect(r.applied).toHaveLength(1)
    const moved = r.blocks.find((x) => x.label === 'C7')!
    expect([moved.date, moved.startMinute, moved.endMinute]).toEqual(['2026-12-03', 480, 540])
    expect(r.blocks).toHaveLength(3)
  })

  it('reports a move with no room and leaves that block where it was', () => {
    const blocks = [b('2026-12-02', 360, 420), b('2026-12-03', 360, 1380, 9)]
    const r = placeMoves(
      blocks,
      [{ id: '2026-12-02@360', from: '2026-12-02', to: '2026-12-03' }],
      win,
    )
    expect(r.applied).toEqual([])
    expect(r.noRoom).toHaveLength(1)
    expect(r.blocks.find((x) => x.label === 'C7')!.date).toBe('2026-12-02')
  })

  it('a preview over blocks then placing it keeps every block and the day limit', () => {
    const blocks = [
      b('2026-12-02', 360, 420),
      b('2026-12-02', 420, 480, 8),
      b('2026-12-02', 480, 540, 9),
    ]
    const preview = previewRebalance({
      items: blocksToItems(blocks, '2026-12-02'),
      today: '2026-12-02',
      lastDay: '2026-12-04',
      ceilingItems: 1,
    })
    const r = placeMoves(blocks, preview.moves, win)
    expect(r.blocks).toHaveLength(3)
    const perDay = new Map<string, number>()
    for (const x of r.blocks) perDay.set(x.date, (perDay.get(x.date) ?? 0) + 1)
    expect(Math.max(...perDay.values())).toBe(1)
  })
})

describe('history rows (PLN-186)', () => {
  it('round-trips an entry and carries the next sequence', () => {
    const h = appendHistory(
      { entries: [], nextSeq: 1 },
      { day: '2026-12-02', kind: 'rebalance-accepted', counts: { items: 2, days: 3 } },
    )
    const row = entryToRow(h.entries[0]!)
    const back = historyFromRows([row])
    expect(back.entries[0]).toEqual(h.entries[0])
    expect(back.nextSeq).toBe(2)
  })

  it('skips an unknown kind and unreadable counts instead of failing', () => {
    const rows = [
      {
        seq: 1,
        day: '2026-12-02',
        kind: 'mystery',
        summary: 's',
        counts: '{}',
        linkDay: '2026-12-02',
      },
      {
        seq: 2,
        day: '2026-12-02',
        kind: 'item-dropped',
        summary: 's',
        counts: '{nope',
        linkDay: '2026-12-02',
      },
    ]
    const h = historyFromRows(rows)
    expect(h.entries).toEqual([])
    expect(h.nextSeq).toBe(3)
  })
})
