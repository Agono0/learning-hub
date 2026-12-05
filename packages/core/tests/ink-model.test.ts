import { describe, expect, it } from 'vitest'
import {
  chunkStroke,
  copyStrokes,
  decodeStroke,
  encodeStroke,
  eraseStrokes,
  erasePixels,
  moveStrokes,
  scaleStrokes,
  selectInside,
  selectionBox,
  simplifyStroke,
  strokeBox,
  strokeHit,
  strokesToSvg,
  type InkPoint,
  type InkStroke,
} from '../src/ink/index'

const pt = (x: number, y: number, p = 0.5, t = 0): InkPoint => ({ x, y, p, t })
const line = (id: string, x0: number, y0: number, x1: number, y1: number, n = 11): InkStroke => ({
  id,
  kind: 'pen',
  color: '#112233',
  width: 2,
  points: Array.from({ length: n }, (_, i) =>
    pt(x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1), 0.5, i * 8),
  ),
})

describe('payload round trip (INK-001)', () => {
  it('encodes and decodes within the stored precision', () => {
    const s: InkStroke = {
      id: 'a',
      kind: 'highlighter',
      color: '#ffee00',
      width: 6,
      points: [pt(10.123, 20.456, 0.25, 0), pt(11.5, 22, 0.9, 16), pt(13.37, 25.01, 1, 33)],
      splitFrom: 'parent',
    }
    const back = decodeStroke('a', JSON.parse(JSON.stringify(encodeStroke(s))))!
    expect(back.kind).toBe('highlighter')
    expect(back.splitFrom).toBe('parent')
    expect(back.points).toHaveLength(3)
    expect(back.points[0]!.x).toBeCloseTo(10.12, 2)
    expect(back.points[2]!.y).toBeCloseTo(25.01, 2)
    expect(back.points[1]!.p).toBeCloseTo(0.9, 2)
    expect(back.points[2]!.t).toBe(33)
  })
  it('clamps pressure into range', () => {
    const back = decodeStroke(
      'a',
      encodeStroke({ ...line('a', 0, 0, 1, 1, 2), points: [pt(0, 0, 4), pt(1, 1, -2)] }),
    )!
    expect(back.points[0]!.p).toBe(1)
    expect(back.points[1]!.p).toBe(0)
  })
  it('delta storage is smaller than absolute for a smooth stroke', () => {
    const p = encodeStroke(line('a', 100, 100, 200, 200, 200))
    expect(Math.max(...p.d.slice(4).map(Math.abs))).toBeLessThan(200)
  })
  it('refuses unknown versions and malformed bodies without throwing', () => {
    expect(decodeStroke('a', null)).toBeNull()
    expect(decodeStroke('a', { v: 99, k: 'pen', c: '#000', w: 1, d: [] })).toBeNull()
    expect(decodeStroke('a', { v: 1, k: 'pen', c: '#000', w: 1, d: [1, 2, 3] })).toBeNull()
    expect(decodeStroke('a', { v: 1, k: 'laser', c: '#000', w: 1, d: [] })).toBeNull()
    expect(decodeStroke('a', { v: 1, k: 'pen', c: '#000', w: 0, d: [] })).toBeNull()
    expect(decodeStroke('a', { v: 1, k: 'pen', c: '#000', w: 1, d: [1, 2, NaN, 4] })).toBeNull()
  })
  it('cuts an over-long stroke into pieces that share a joint point', () => {
    const long = line('s', 0, 0, 100, 0, 25)
    const parts = chunkStroke(long, 10)
    expect(parts.length).toBeGreaterThan(2)
    expect(parts[0]!.points.at(-1)).toEqual(parts[1]!.points[0])
    expect(parts.every((p) => p.points.length <= 10)).toBe(true)
    expect(chunkStroke(long, 100)).toEqual([long])
  })
})

describe('simplification', () => {
  it('collapses a straight line to its ends', () => {
    const out = simplifyStroke(line('a', 0, 0, 100, 0, 50).points, 0.5)
    expect(out).toHaveLength(2)
  })
  it('keeps a corner', () => {
    const pts = [pt(0, 0), pt(50, 0), pt(100, 0), pt(100, 50), pt(100, 100)]
    const out = simplifyStroke(pts, 1)
    expect(out.map((p) => [p.x, p.y])).toEqual([
      [0, 0],
      [100, 0],
      [100, 100],
    ])
  })
  it('epsilon 0 and tiny inputs are unchanged', () => {
    const pts = [pt(0, 0), pt(1, 1), pt(2, 0)]
    expect(simplifyStroke(pts, 0)).toEqual(pts)
    expect(simplifyStroke(pts.slice(0, 2), 5)).toEqual(pts.slice(0, 2))
  })
  it('does not overflow the stack on 5000 points', () => {
    const pts = Array.from({ length: 5000 }, (_, i) => pt(i, Math.sin(i / 20) * 50))
    expect(simplifyStroke(pts, 0.5).length).toBeLessThan(5000)
  })
})

describe('eraser modes (INK-005)', () => {
  const a = line('a', 0, 0, 100, 0)
  const b = line('b', 0, 50, 100, 50)
  it('hit test includes the pen width', () => {
    expect(strokeHit(a, 50, 3, 2)).toBe(true) // 3 away, radius 2 + half width 1
    expect(strokeHit(a, 50, 4, 2)).toBe(false)
    expect(strokeHit(a, 500, 0, 5)).toBe(false)
  })
  it('stroke eraser removes only what it touches', () => {
    const r = eraseStrokes([a, b], 50, 0, 3)
    expect(r.removed).toEqual(['a'])
    expect(r.kept.map((s) => s.id)).toEqual(['b'])
  })
  it('pixel eraser splits one stroke in two and keeps lineage', () => {
    const parts = erasePixels(a, 50, 0, 6)
    expect(parts).toHaveLength(2)
    expect(parts.every((p) => p.splitFrom === 'a')).toBe(true)
    expect(Math.max(...parts[0]!.points.map((p) => p.x))).toBeLessThan(50)
    expect(Math.min(...parts[1]!.points.map((p) => p.x))).toBeGreaterThan(50)
    expect(parts[0]!.color).toBe(a.color)
  })
  it('splitting a split keeps the first ancestor', () => {
    const [left] = erasePixels(a, 50, 0, 6)
    const again = erasePixels(left!, 20, 0, 4)
    expect(again.every((p) => p.splitFrom === 'a')).toBe(true)
  })
  it('an untouched stroke comes back as is', () => {
    expect(erasePixels(a, 50, 40, 3)).toEqual([a])
  })
  it('erasing the whole stroke leaves nothing', () => {
    const tiny: InkStroke = { ...a, points: [pt(5, 5), pt(6, 5)] }
    expect(erasePixels(tiny, 5.5, 5, 10)).toEqual([])
  })
  it('splits through a gap between points the eraser never covers', () => {
    const sparse: InkStroke = { ...a, points: [pt(0, 0), pt(100, 0)] }
    const parts = erasePixels(sparse, 50, 0, 3)
    expect(parts).toHaveLength(2)
  })
})

describe('selection transforms (INK-004)', () => {
  const a = line('a', 10, 10, 30, 10)
  const b = line('b', 100, 100, 120, 100)
  it('computes boxes including the pen width', () => {
    expect(strokeBox(a)).toEqual({ x0: 9, y0: 9, x1: 31, y1: 11 })
    expect(strokeBox({ ...a, points: [] })).toBeNull()
    expect(selectionBox([a, b])).toEqual({ x0: 9, y0: 9, x1: 121, y1: 101 })
    expect(selectionBox([])).toBeNull()
  })
  it('selects only strokes fully inside the rectangle', () => {
    expect(selectInside([a, b], { x0: 0, y0: 0, x1: 50, y1: 50 }).map((s) => s.id)).toEqual(['a'])
    expect(selectInside([a, b], { x0: 20, y0: 0, x1: 50, y1: 50 })).toEqual([])
  })
  it('moves without mutating the original', () => {
    const [m] = moveStrokes([a], 5, -3)
    expect(m!.points[0]).toMatchObject({ x: 15, y: 7 })
    expect(a.points[0]).toMatchObject({ x: 10, y: 10 })
  })
  it('scales about a point and scales the width with it', () => {
    const [s] = scaleStrokes([a], 2, 10, 10)
    expect(s!.points.at(-1)).toMatchObject({ x: 50, y: 10 })
    expect(s!.width).toBe(4)
    expect(scaleStrokes([a], 0, 0, 0)[0]).toEqual(a)
    expect(scaleStrokes([a], NaN, 0, 0)[0]).toEqual(a)
  })
  it('copies with fresh ids, an offset and no lineage', () => {
    const src: InkStroke = { ...a, splitFrom: 'x' }
    const [c] = copyStrokes([src], (id) => `${id}-copy`)
    expect(c!.id).toBe('a-copy')
    expect(c!.points[0]).toMatchObject({ x: 22, y: 22 })
    expect('splitFrom' in c!).toBe(false)
  })
})

describe('SVG export (INK-008)', () => {
  it('writes paths, dots, a background and a translucent highlighter', () => {
    const dot: InkStroke = { id: 'd', kind: 'pen', color: 'red', width: 4, points: [pt(5, 6)] }
    const hl: InkStroke = { ...line('h', 0, 0, 10, 0, 3), kind: 'highlighter', color: '#ffee00' }
    const svg = strokesToSvg([line('a', 0, 0, 10, 10, 3), dot, hl], 200, 100, '#ffffff')
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg).toContain('viewBox="0 0 200 100"')
    expect(svg).toContain('<rect width="100%" height="100%" fill="#ffffff"/>')
    expect(svg).toContain('M0 0 L5 5 L10 10')
    expect(svg).toContain('<circle cx="5" cy="6" r="2"')
    expect(svg).toContain('stroke-opacity="0.4"')
    expect(svg.trimEnd().endsWith('</svg>')).toBe(true)
  })
  it('never lets a hostile colour break out of the attribute', () => {
    const s: InkStroke = { ...line('a', 0, 0, 1, 1, 2), color: '"/><script>alert(1)</script>' }
    const svg = strokesToSvg([s], 10, 10, '"><x>')
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('<x>')
    expect(svg).toContain('stroke="#000000"')
  })
  it('skips empty strokes and handles an empty page', () => {
    expect(strokesToSvg([{ ...line('a', 0, 0, 1, 1), points: [] }], 10, 10)).not.toContain('<path')
    expect(strokesToSvg([], 10, 10)).toContain('</svg>')
  })
})
