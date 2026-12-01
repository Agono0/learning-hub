import { describe, expect, it } from 'vitest'
import {
  HISTORY_LIMIT,
  canRedo,
  canUndo,
  initialInkState,
  newInkIdPrefix,
  inkReducer,
  type InkAction,
  type InkEditorState,
} from '../src/ink/editor'
import type { InkPoint } from '../src/ink/index'

const pts = (...xy: [number, number][]): InkPoint[] =>
  xy.map(([x, y], i) => ({ x, y, p: 0.5, t: i * 10 }))
const run = (s: InkEditorState, ...acts: InkAction[]) => acts.reduce(inkReducer, s)
const draw = (s: InkEditorState, from: number, to: number, y = 0) =>
  inkReducer(s, { type: 'commit-stroke', points: pts([from, y], [(from + to) / 2, y], [to, y]) })

describe('drawing', () => {
  it('commits a pen stroke with the current colour and width, smoothed', () => {
    let s = run(initialInkState(), { type: 'color', color: '#ff0000' }, { type: 'width', width: 5 })
    s = draw(s, 0, 100)
    expect(s.strokes).toHaveLength(1)
    expect(s.strokes[0]).toMatchObject({ id: 's0', kind: 'pen', color: '#ff0000', width: 5 })
    expect(s.strokes[0]!.points).toHaveLength(2) // the straight middle point is smoothed away
  })
  it('a highlighter is wider and kept as its own kind', () => {
    const s = draw(run(initialInkState(), { type: 'tool', tool: 'highlighter' }), 0, 50)
    expect(s.strokes[0]).toMatchObject({ kind: 'highlighter', width: 12 })
  })
  it('ignores a stroke from an eraser tool and an empty stroke', () => {
    const s = initialInkState()
    expect(
      inkReducer(run(s, { type: 'tool', tool: 'select' }), {
        type: 'commit-stroke',
        points: pts([0, 0]),
      }).strokes,
    ).toHaveLength(0)
    expect(inkReducer(s, { type: 'commit-stroke', points: [] })).toBe(s)
  })
  it('ids never collide across strokes', () => {
    const s = draw(draw(initialInkState(), 0, 10), 0, 10, 20)
    expect(s.strokes.map((x) => x.id)).toEqual(['s0', 's1'])
  })
  it('continues numbering after loaded strokes', () => {
    const loaded = draw(initialInkState(), 0, 10).strokes
    expect(draw(initialInkState(loaded), 0, 10, 5).strokes.at(-1)!.id).toBe('s1')
  })
  it('refuses a bad width and caps a huge one', () => {
    const s = initialInkState()
    expect(inkReducer(s, { type: 'width', width: -1 })).toBe(s)
    expect(inkReducer(s, { type: 'width', width: NaN })).toBe(s)
    expect(inkReducer(s, { type: 'width', width: 500 }).width).toBe(60)
  })
})

describe('history', () => {
  it('undoes and redoes one edit at a time', () => {
    let s = draw(draw(initialInkState(), 0, 10), 0, 10, 20)
    expect(canUndo(s)).toBe(true)
    s = inkReducer(s, { type: 'undo' })
    expect(s.strokes).toHaveLength(1)
    expect(canRedo(s)).toBe(true)
    s = inkReducer(s, { type: 'redo' })
    expect(s.strokes).toHaveLength(2)
    expect(canRedo(s)).toBe(false)
  })
  it('a new edit after an undo drops the redo branch', () => {
    let s = draw(draw(initialInkState(), 0, 10), 0, 10, 20)
    s = inkReducer(s, { type: 'undo' })
    s = draw(s, 0, 10, 40)
    expect(canRedo(s)).toBe(false)
  })
  it('undo and redo at the ends are no-ops', () => {
    const s = initialInkState()
    expect(inkReducer(s, { type: 'undo' })).toBe(s)
    expect(inkReducer(s, { type: 'redo' })).toBe(s)
  })
  it('history is capped', () => {
    let s = initialInkState()
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) s = draw(s, 0, 10, i)
    expect(s.past.length).toBe(HISTORY_LIMIT)
  })
  it('clear is one undoable step', () => {
    let s = draw(draw(initialInkState(), 0, 10), 0, 10, 20)
    s = inkReducer(s, { type: 'clear' })
    expect(s.strokes).toHaveLength(0)
    expect(inkReducer(s, { type: 'undo' }).strokes).toHaveLength(2)
    expect(inkReducer(initialInkState(), { type: 'clear' }).strokes).toHaveLength(0)
  })
})

describe('erasers', () => {
  const two = () => draw(draw(initialInkState(), 0, 100, 0), 0, 100, 50)
  it('the stroke eraser removes whole strokes and is one undo step', () => {
    let s = run(
      two(),
      { type: 'tool', tool: 'stroke-eraser' },
      { type: 'erase-at', x: 50, y: 0, radius: 3 },
    )
    expect(s.strokes.map((x) => x.id)).toEqual(['s1'])
    s = inkReducer(s, { type: 'undo' })
    expect(s.strokes).toHaveLength(2)
  })
  it('the pixel eraser cuts a stroke in two with fresh ids and lineage', () => {
    const s = run(
      two(),
      { type: 'tool', tool: 'pixel-eraser' },
      { type: 'erase-at', x: 50, y: 0, radius: 6 },
    )
    expect(s.strokes).toHaveLength(3)
    const ids = s.strokes.map((x) => x.id)
    expect(new Set(ids).size).toBe(3)
    expect(s.strokes.filter((x) => x.splitFrom === 's0')).toHaveLength(2)
  })
  it('erasing where nothing is leaves state untouched (no history entry)', () => {
    const base = run(two(), { type: 'tool', tool: 'stroke-eraser' })
    expect(inkReducer(base, { type: 'erase-at', x: 500, y: 500, radius: 3 })).toBe(base)
    const px = run(two(), { type: 'tool', tool: 'pixel-eraser' })
    expect(inkReducer(px, { type: 'erase-at', x: 500, y: 500, radius: 3 })).toBe(px)
  })
  it('erase actions do nothing with a drawing tool', () => {
    const s = two()
    expect(inkReducer(s, { type: 'erase-at', x: 50, y: 0, radius: 9 })).toBe(s)
  })
})

describe('selection', () => {
  const base = () =>
    run(draw(draw(initialInkState(), 10, 30, 10), 100, 120, 100), { type: 'tool', tool: 'select' })
  it('selects strokes inside a rectangle', () => {
    const s = inkReducer(base(), { type: 'select-rect', rect: { x0: 0, y0: 0, x1: 50, y1: 50 } })
    expect(s.selection).toEqual(['s0'])
  })
  it('moves the selection as one undoable step and leaves others alone', () => {
    let s = run(
      base(),
      { type: 'select-rect', rect: { x0: 0, y0: 0, x1: 50, y1: 50 } },
      { type: 'move-selection', dx: 5, dy: 5 },
    )
    expect(s.strokes[0]!.points[0]).toMatchObject({ x: 15, y: 15 })
    expect(s.strokes[1]!.points[0]).toMatchObject({ x: 100, y: 100 })
    s = inkReducer(s, { type: 'undo' })
    expect(s.strokes[0]!.points[0]).toMatchObject({ x: 10, y: 10 })
  })
  it('scales the selection', () => {
    const s = run(
      base(),
      { type: 'select-rect', rect: { x0: 0, y0: 0, x1: 50, y1: 50 } },
      { type: 'scale-selection', factor: 2, cx: 10, cy: 10 },
    )
    expect(s.strokes[0]!.points.at(-1)).toMatchObject({ x: 50 })
    expect(s.strokes[0]!.width).toBe(6)
  })
  it('deletes the selection and clears it', () => {
    const s = run(
      base(),
      { type: 'select-rect', rect: { x0: 0, y0: 0, x1: 50, y1: 50 } },
      { type: 'delete-selection' },
    )
    expect(s.strokes.map((x) => x.id)).toEqual(['s1'])
    expect(s.selection).toEqual([])
  })
  it('duplicates the selection with new ids and selects the copies', () => {
    const s = run(
      base(),
      { type: 'select-rect', rect: { x0: 0, y0: 0, x1: 50, y1: 50 } },
      { type: 'duplicate-selection' },
    )
    expect(s.strokes).toHaveLength(3)
    expect(s.selection).toEqual([s.strokes[2]!.id])
    expect(s.strokes[2]!.id).not.toBe('s0')
  })
  it('selection actions with nothing selected are no-ops', () => {
    const s = base()
    for (const a of [
      { type: 'move-selection', dx: 1, dy: 1 },
      { type: 'scale-selection', factor: 2, cx: 0, cy: 0 },
      { type: 'delete-selection' },
      { type: 'duplicate-selection' },
      { type: 'clear-selection' },
    ] as InkAction[])
      expect(inkReducer(s, a)).toBe(s)
  })
  it('a no-change scale or move does not add history', () => {
    const sel = run(base(), { type: 'select-rect', rect: { x0: 0, y0: 0, x1: 50, y1: 50 } })
    expect(inkReducer(sel, { type: 'scale-selection', factor: 1, cx: 0, cy: 0 })).toBe(sel)
    expect(inkReducer(sel, { type: 'move-selection', dx: 0, dy: 0 })).toBe(sel)
    expect(inkReducer(sel, { type: 'scale-selection', factor: -2, cx: 0, cy: 0 })).toBe(sel)
  })
  it('switching to a drawing tool clears the selection; undo drops dead ids', () => {
    const sel = run(base(), { type: 'select-rect', rect: { x0: 0, y0: 0, x1: 500, y1: 500 } })
    expect(inkReducer(sel, { type: 'tool', tool: 'pen' }).selection).toEqual([])
    const dup = inkReducer(sel, { type: 'duplicate-selection' })
    expect(
      inkReducer(dup, { type: 'undo' }).selection.every((id) => ['s0', 's1'].includes(id)),
    ).toBe(true)
  })
})

describe('stroke ids across devices', () => {
  it('two pads get different prefixes and never produce the same first id', () => {
    let n = 0
    const a = newInkIdPrefix(() => (n++ % 7) / 7)
    const b = newInkIdPrefix(() => 0.99)
    expect(a).not.toBe(b)
    const first = (prefix: string) =>
      draw(initialInkState([], { idPrefix: prefix }), 0, 10).strokes[0]!.id
    expect(first(a)).not.toBe(first(b))
    expect(first(a)).toMatch(/^s-[a-z0-9]{10}-0$/)
  })
  it('a prefixed id is not mistaken for a legacy s<n> id when counting', () => {
    const loaded = draw(initialInkState([], { idPrefix: 's-abc1234567-' }), 0, 10).strokes
    expect(draw(initialInkState(loaded), 0, 10, 5).strokes.at(-1)!.id).toBe('s0')
  })
})
