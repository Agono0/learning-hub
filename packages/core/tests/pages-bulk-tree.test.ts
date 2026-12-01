import { describe, expect, it } from 'vitest'
import {
  EMPTY_SELECTION,
  extendDirection,
  selectAllVisible,
  selectRange,
  shouldAnnounce,
  skippedCount,
  toggleRow,
  withChildren,
} from '../src/pages/tree-selection'
import {
  normalizeConfirm,
  planBulkMove,
  planBulkRestore,
  planBulkShare,
  planBulkState,
  type BulkPage,
} from '../src/pages/bulk-plan'

const pg = (
  id: string,
  parentId: string | null,
  position: number,
  extra: Partial<BulkPage> = {},
): BulkPage => ({
  id,
  parentId,
  position,
  access: 'full',
  ...extra,
})
const tree = [
  pg('a', null, 1),
  pg('a1', 'a', 1),
  pg('b', null, 2),
  pg('c', null, 3),
  pg('d', null, 4),
]

describe('tree selection (PGS-420, 425)', () => {
  it('toggles and refuses the 501st row', () => {
    let s = EMPTY_SELECTION
    const r = toggleRow(s, 'a')
    expect(r.ok && r.selection.selected).toEqual(['a'])
    if (r.ok) s = r.selection
    expect(toggleRow(s, 'b', 1)).toMatchObject({ ok: false, reason: 'limit', limit: 1 })
    const off = toggleRow(s, 'a')
    expect(off.ok && off.selection.selected).toEqual([])
  })
  it('ranges over visible rows from the anchor, either direction', () => {
    const vis = ['a', 'b', 'c', 'd']
    const first = toggleRow(EMPTY_SELECTION, 'b')
    if (!first.ok) throw new Error('limit')
    const s = first.selection
    const r = selectRange(s, vis, 'd')
    expect(r.ok && [...r.selection.selected].sort()).toEqual(['b', 'c', 'd'])
    const back = selectRange(s, vis, 'a')
    expect(back.ok && [...back.selection.selected].sort()).toEqual(['a', 'b'])
  })
  it('select all uses visible rows and honors the limit', () => {
    expect(selectAllVisible(['a', 'b']).ok).toBe(true)
    expect(selectAllVisible(['a', 'b', 'c'], 2).ok).toBe(false)
  })
  it('includes children only when asked and counts skipped rows', () => {
    const kids: Record<string, string[]> = { a: ['a1'], a1: [] }
    expect(withChildren(['a'], (id) => kids[id] ?? [])).toEqual(['a', 'a1'])
    expect(skippedCount(['a', 'b'], (id) => id === 'a')).toBe(1)
  })
  it('swaps horizontal extension in RTL and throttles announcements', () => {
    expect(extendDirection('ArrowRight', false)).toBe(1)
    expect(extendDirection('ArrowRight', true)).toBe(-1)
    expect(extendDirection('ArrowDown', true)).toBe(1)
    expect(shouldAnnounce(0, 999)).toBe(false)
    expect(shouldAnnounce(0, 1000)).toBe(true)
  })
})

describe('bulk move (PGS-421)', () => {
  it('refuses a target inside the selection', () => {
    expect(planBulkMove(tree, ['a'], 'a1')).toBeNull()
    expect(planBulkMove(tree, ['a'], 'a')).toBeNull()
  })
  it('moves only the parent when a child is also selected and keeps order', () => {
    const p = planBulkMove(tree, ['c', 'a1', 'a', 'b'], 'd')!
    expect(p.moves).toEqual(['a', 'b', 'c'])
    expect(p.carried).toEqual(['a1'])
  })
  it('skips pages under a locked target and comment-only pages', () => {
    const t = [
      ...tree,
      pg('lock', null, 5, { locked: true }),
      pg('ro', null, 6, { access: 'comment' }),
    ]
    expect(planBulkMove(t, ['b'], 'lock')!.skipped).toEqual([{ id: 'b', reason: 'locked-target' }])
    expect(planBulkMove(t, ['ro'], 'd')!.skipped).toEqual([{ id: 'ro', reason: 'comment-only' }])
  })
  it('runs over 200 pages as a job with a 10 minute undo', () => {
    const many = Array.from({ length: 201 }, (_, i) => pg(`p${i}`, null, i))
    const p = planBulkMove(
      many,
      many.map((m) => m.id),
      null,
    )!
    expect(p.asJob).toBe(true)
    expect(p.undoMs).toBe(600000)
  })
})

describe('bulk state (PGS-422)', () => {
  it('skips held and comment-only pages and counts external links', () => {
    const t = [
      pg('a', null, 1),
      pg('h', null, 2, { held: true }),
      pg('c', null, 3, { access: 'comment' }),
      pg('x', null, 4),
    ]
    const incoming = (id: string) => (id === 'a' ? ['x'] : id === 'x' ? ['a'] : [])
    const p = planBulkState(t, ['a', 'h', 'c'], incoming)
    expect(p.act).toEqual(['a'])
    expect(p.skipped.map((s) => s.reason)).toEqual(['held', 'comment-only'])
    expect(p.externalLinked).toBe(1)
  })
  it('restore reports fallbacks to the space root', () => {
    const r = planBulkRestore(
      [
        { id: 'a', parentId: 'gone' },
        { id: 'b', parentId: 'here' },
      ],
      new Set(['here']),
    )
    expect(r).toEqual([
      { id: 'a', parentId: null, fallback: true },
      { id: 'b', parentId: 'here', fallback: false },
    ])
  })
})

describe('bulk share (PGS-423)', () => {
  it('never lowers and only changes pages with full access', () => {
    const p = planBulkShare(
      [
        { id: '1', actorAccess: 'full', existing: 'edit' },
        { id: '2', actorAccess: 'full', existing: 'view' },
        { id: '3', actorAccess: 'edit', existing: null },
        { id: '4', actorAccess: 'full', existing: null },
      ],
      'comment',
    )
    expect(p).toMatchObject({
      add: ['2', '4'],
      skippedHigher: ['1'],
      skippedNoAccess: ['3'],
      needsTypedConfirm: false,
    })
  })
  it('needs a typed confirm over 100 pages', () => {
    const many = Array.from({ length: 101 }, (_, i) => ({
      id: `${i}`,
      actorAccess: 'full' as const,
      existing: null,
    }))
    expect(planBulkShare(many, 'view').needsTypedConfirm).toBe(true)
    expect(normalizeConfirm(' ١٠١ ')).toBe('101')
    expect(normalizeConfirm('Café')).toBe('cafe')
  })
})
