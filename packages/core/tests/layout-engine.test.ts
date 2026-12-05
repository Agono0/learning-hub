import { describe, expect, it } from 'vitest'
import {
  MAX_PLACEMENTS,
  applySlots,
  canRedo,
  canUndo,
  commit,
  deriveBoxes,
  discard,
  firstFreeSlot,
  isDirty,
  layoutFor,
  layoutFromLegacyOrder,
  mirrorBox,
  moveSlot,
  orderFromLayout,
  overlaps,
  parseLayoutDoc,
  readingOrder,
  redo,
  resizeSlot,
  resolveLayout,
  startEdit,
  tidy,
  undo,
  type LayoutDoc,
} from '../src/layout-engine'

const base = (items: unknown[] = []) => ({
  v: 1,
  id: 'main',
  name: 'Main',
  surface: 'dashboard',
  items,
})
const item = (id: string, x: number, y: number, w = 4, h = 4) => ({
  id,
  widget: id,
  config: {},
  pos: { lg: { x, y, w, h } },
})

describe('parseLayoutDoc', () => {
  it('validates a document and keeps unknown fields for a newer version', () => {
    const r = parseLayoutDoc({ ...base([item('a', 0, 0)]), v: 2, futureThing: { k: 1 } })
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.doc.extra).toEqual({ futureThing: { k: 1 } })
  })
  it('reports the failing path and refuses duplicates and too many placements', () => {
    expect(parseLayoutDoc(base([item('a', 0, 0), item('a', 4, 0)])).ok).toBe(false)
    const r = parseLayoutDoc({ ...base(), name: '' })
    expect(r.ok === false && r.issues.some((i) => i.path === 'name')).toBe(true)
    expect(
      parseLayoutDoc(
        base(Array.from({ length: MAX_PLACEMENTS + 1 }, (_, i) => item(`i${i}`, 0, i))),
      ).ok,
    ).toBe(false)
  })
  it('clamps a box that hangs off the grid and 200 placements validate fast', () => {
    const r = parseLayoutDoc(base([item('a', 10, 0, 6)]))
    expect(r.ok && r.doc.items[0].pos.lg!.x).toBe(6)
    const t = performance.now()
    expect(
      parseLayoutDoc(
        base(
          Array.from({ length: 200 }, (_, i) => item(`i${i}`, (i % 3) * 4, Math.floor(i / 3) * 4)),
        ),
      ).ok,
    ).toBe(true)
    expect(performance.now() - t).toBeLessThan(200)
  })
})

describe('resolveLayout', () => {
  it('pushes overlapping items down deterministically and never overlaps', () => {
    const slots = [
      { id: 'b', box: { x: 0, y: 0, w: 6, h: 4 } },
      { id: 'a', box: { x: 0, y: 0, w: 6, h: 4 } },
      { id: 'c', box: { x: 3, y: 2, w: 6, h: 4 } },
    ]
    const out = resolveLayout(slots)
    for (const p of out)
      for (const q of out) if (p !== q) expect(overlaps(p.box, q.box)).toBe(false)
    expect(out.map((s) => s.id)).toEqual(resolveLayout([...slots].reverse()).map((s) => s.id))
    expect(out[0].id).toBe('a')
  })
  it('compacts upward and keeps locked items in place', () => {
    const out = resolveLayout([
      { id: 'a', box: { x: 0, y: 10, w: 4, h: 2 } },
      { id: 'l', box: { x: 4, y: 3, w: 4, h: 2 }, lock: true },
    ])
    expect(out.find((s) => s.id === 'a')!.box.y).toBe(0)
    expect(out.find((s) => s.id === 'l')!.box.y).toBe(3)
  })
  it('the dragged item wins its cell and pushes the rest', () => {
    const out = resolveLayout(
      [
        { id: 'a', box: { x: 0, y: 0, w: 6, h: 4 } },
        { id: 'b', box: { x: 0, y: 0, w: 6, h: 4 } },
      ],
      ['b'],
    )
    expect(out.find((s) => s.id === 'b')!.box.y).toBe(0)
    expect(out.find((s) => s.id === 'a')!.box.y).toBe(4)
  })
})

describe('breakpoints and RTL', () => {
  const doc = (
    parseLayoutDoc(base([item('a', 6, 0), item('b', 0, 0), item('c', 0, 4)])) as {
      ok: true
      doc: LayoutDoc
    }
  ).doc
  it('derives sm by stacking in lg reading order', () => {
    const sm = layoutFor(doc, 'sm')
    expect(readingOrder(sm)).toEqual(['b', 'a', 'c'])
    expect(sm.every((s) => s.box.x === 0 && s.box.w === 12)).toBe(true)
  })
  it('falls back from md to lg', () => {
    expect(deriveBoxes(doc.items, 'md').map((b) => b.box)).toEqual(doc.items.map((p) => p.pos.lg))
  })
  it('mirrors x and keeps width and row', () => {
    expect(mirrorBox({ x: 0, y: 3, w: 4, h: 2 })).toEqual({ x: 8, y: 3, w: 4, h: 2 })
    expect(mirrorBox(mirrorBox({ x: 5, y: 0, w: 3, h: 1 }))).toEqual({ x: 5, y: 0, w: 3, h: 1 })
  })
})

describe('keyboard editing', () => {
  const slots = [
    { id: 'a', box: { x: 2, y: 0, w: 4, h: 3 } },
    { id: 'b', box: { x: 6, y: 0, w: 4, h: 3 } },
  ]
  it('moves one cell and swaps left and right in RTL', () => {
    expect(moveSlot(slots, 'a', 'right').find((s) => s.id === 'a')!.box.x).toBeGreaterThanOrEqual(0)
    expect(moveSlot([slots[0]], 'a', 'left').find((s) => s.id === 'a')!.box.x).toBe(1)
    expect(moveSlot([slots[0]], 'a', 'left', true).find((s) => s.id === 'a')!.box.x).toBe(3)
  })
  it('resizes inside limits and ignores locked items', () => {
    const r = resizeSlot([slots[0]], 'a', 'right', { minW: 2, minH: 1, maxW: 5, maxH: 10 })
    expect(r[0].box.w).toBe(5)
    expect(resizeSlot([r[0]], 'a', 'right', { minW: 2, minH: 1, maxW: 5, maxH: 10 })[0].box.w).toBe(
      5,
    )
    expect(moveSlot([{ ...slots[0], lock: true }], 'a', 'down')[0].box.y).toBe(0)
  })
  it('finds the first free slot and tidies', () => {
    expect(firstFreeSlot(slots, 4, 2)).toEqual({ x: 0, y: 3, w: 4, h: 2 })
    expect(firstFreeSlot(slots, 12, 2).y).toBe(3)
    expect(tidy([{ id: 'x', box: { x: 0, y: 9, w: 3, h: 3 } }])[0].box.y).toBe(0)
  })
})

describe('history', () => {
  const doc = (parseLayoutDoc(base([item('a', 0, 0)])) as { ok: true; doc: LayoutDoc }).doc
  it('undoes, redoes, ignores no-ops and discards to the saved document exactly', () => {
    let s = startEdit(doc)
    const moved = applySlots(doc, 'lg', [{ id: 'a', box: { x: 4, y: 0, w: 4, h: 4 } }])
    s = commit(s, moved)
    expect(commit(s, moved)).toBe(s)
    expect(isDirty(s)).toBe(true)
    expect(canUndo(s)).toBe(true)
    s = undo(s)
    expect(s.present).toEqual(doc)
    expect(canRedo(s)).toBe(true)
    s = redo(s)
    expect(s.present).toEqual(moved)
    expect(discard(s).present).toEqual(doc)
    expect(isDirty(discard(s))).toBe(false)
  })
})

describe('legacy dashboard order migration', () => {
  const widgets = [
    { id: 'daily', span: 'full' as const },
    { id: 'quote', span: 'half' as const },
    { id: 'agenda', span: 'half' as const },
    { id: 'stats', span: 'full' as const },
    { id: 'odd', span: 'half' as const },
  ]
  it('keeps full rows, pairs halves and preserves order', () => {
    const doc = layoutFromLegacyOrder(
      ['daily', 'quote', 'agenda', 'stats', 'odd', 'gone', 'quote'],
      widgets,
    )
    expect(orderFromLayout(doc)).toEqual(['daily', 'quote', 'agenda', 'stats', 'odd'])
    const quote = doc.items.find((i) => i.id === 'quote')!.pos.lg!
    const agenda = doc.items.find((i) => i.id === 'agenda')!.pos.lg!
    expect(quote.y).toBe(agenda.y)
    expect(quote.x).toBe(0)
    expect(agenda.x).toBe(6)
    const resolved = layoutFor(doc, 'lg')
    expect(resolved.map((s) => s.box)).toEqual(
      doc.items.map((i) => i.pos.lg).sort((a, b) => a!.y - b!.y || a!.x - b!.x),
    )
  })
  it('puts a trailing half on its own row before a full widget', () => {
    const doc = layoutFromLegacyOrder(['quote', 'stats'], widgets)
    expect(doc.items.find((i) => i.id === 'stats')!.pos.lg!.y).toBeGreaterThan(
      doc.items.find((i) => i.id === 'quote')!.pos.lg!.y,
    )
  })
})

import { addPlacement, placeSlot, removePlacement } from '../src/layout-engine'

describe('editing helpers', () => {
  const doc = (
    parseLayoutDoc(base([item('a', 0, 0, 6, 4), item('b', 6, 0, 6, 4)])) as {
      ok: true
      doc: LayoutDoc
    }
  ).doc
  it('places a slot at a box and pushes the rest', () => {
    const out = placeSlot(layoutFor(doc, 'lg'), 'b', { x: 0, y: 0, w: 6, h: 4 })
    expect(out.find((s) => s.id === 'b')!.box).toEqual({ x: 0, y: 0, w: 6, h: 4 })
    expect(out.find((s) => s.id === 'a')!.box.y).toBe(4)
  })
  it('adds at a free slot with a unique id and removes', () => {
    const next = addPlacement(doc, 'a', { w: 6, h: 4 })
    expect(next.items.map((p) => p.id)).toEqual(['a', 'b', 'a-2'])
    const box = next.items[2].pos.lg!
    expect(overlaps(box, doc.items[0].pos.lg!)).toBe(false)
    expect(next.items[2].pos.sm!.w).toBe(12)
    expect(removePlacement(next, 'a-2').items).toHaveLength(2)
  })
})
