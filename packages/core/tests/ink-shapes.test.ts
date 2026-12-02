/**
 * Shape recognition (spec 18.01, INK-003).
 *
 * The fixtures are strokes a person would actually draw: a box that is slightly off at the corners, a
 * circle that does not close, a line with a wobble. The refusals matter as much as the recognitions —
 * a squiggle and a blob must come back null, because the recogniser's job is to leave them alone.
 */
import { describe, it, expect } from 'vitest'
import type { InkPoint } from '../src/ink/index'
import { SHAPE_HOLD_MS, SHAPE_TOLERANCE, recogniseShape, shapeHandles } from '../src/ink/shapes'

const pt = (x: number, y: number): InkPoint => ({ x, y, p: 0.5, t: 0 })

/** A rough rectangle: four sides sampled with a wobble well inside the tolerance. */
function roughRectangle(w = 100, h = 60, wobble = 3): InkPoint[] {
  const out: InkPoint[] = []
  const step = 5
  for (let x = 0; x <= w; x += step) out.push(pt(x, wobble * Math.sin(x / 10)))
  for (let y = 0; y <= h; y += step) out.push(pt(w + wobble * Math.sin(y / 10), y))
  for (let x = w; x >= 0; x -= step) out.push(pt(x, h + wobble * Math.sin(x / 10)))
  for (let y = h; y >= 0; y -= step) out.push(pt(wobble * Math.sin(y / 10), y))
  return out
}

/** A rough circle: 48 samples, radius off by a few units, ends meeting. */
function roughCircle(r = 50, jitter = 2): InkPoint[] {
  const out: InkPoint[] = []
  const n = 48
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const rr = r + jitter * Math.sin(a * 3)
    out.push(pt(r + rr * Math.cos(a), r + rr * Math.sin(a)))
  }
  return out
}

describe('recogniseShape', () => {
  it('turns a rough rectangle into a clean rectangle', () => {
    const shape = recogniseShape(roughRectangle())!
    expect(shape.kind).toBe('rectangle')
    // Four corners and back to the start: five points, each exactly on the recognised box.
    expect(shape.points).toHaveLength(5)
    const { minX, minY, maxX, maxY } = shape.bounds
    expect(shape.points[0]).toMatchObject({ x: minX, y: minY })
    expect(shape.points[1]).toMatchObject({ x: maxX, y: minY })
    expect(shape.points[2]).toMatchObject({ x: maxX, y: maxY })
    expect(shape.points[3]).toMatchObject({ x: minX, y: maxY })
    expect(shape.points[4]).toMatchObject({ x: minX, y: minY })
    // The box is the stroke's own size, within the wobble.
    expect(maxX - minX).toBeGreaterThan(95)
    expect(maxY - minY).toBeGreaterThan(55)
  })

  it('turns a rough circle into an ellipse', () => {
    const shape = recogniseShape(roughCircle())
    expect(shape?.kind).toBe('ellipse')
    expect(shape!.points.length).toBeGreaterThan(32)
  })

  it('recognises a line with a wobble, between the stroke ends', () => {
    const points = Array.from({ length: 20 }, (_, i) => pt(i * 5, Math.sin(i / 2) * 2))
    const shape = recogniseShape(points)
    expect(shape?.kind).toBe('line')
    expect(shape?.points).toHaveLength(2)
    expect(shape!.points[0]).toMatchObject({ x: 0, y: 0 })
    expect(shape!.points[1]!.x).toBeCloseTo(95, 0)
  })

  it('recognises a triangle', () => {
    const points = [pt(0, 0), pt(60, 0), pt(30, 52), pt(0, 0)]
    const shape = recogniseShape(points)
    expect(shape?.kind).toBe('triangle')
  })

  it('refuses a squiggle beyond the tolerance', () => {
    const points = Array.from({ length: 30 }, (_, i) => pt(i * 4, Math.sin(i / 2) * 30))
    expect(recogniseShape(points)).toBeNull()
  })

  it('refuses a blob that is neither a box nor an ellipse', () => {
    const points: InkPoint[] = []
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2
      const r = 40 + 22 * Math.sin(a * 2)
      points.push(pt(40 + r * Math.cos(a), 40 + r * Math.sin(a)))
    }
    expect(recogniseShape(points)).toBeNull()
  })

  it('refuses a dot, because a slip is not a shape', () => {
    expect(recogniseShape([pt(10, 10), pt(11, 11), pt(12, 10)])).toBeNull()
  })

  it('refuses a single point and an empty stroke', () => {
    expect(recogniseShape([])).toBeNull()
    expect(recogniseShape([pt(1, 1)])).toBeNull()
  })

  it('keeps the pen pressure and the time span on the clean points', () => {
    const points = roughRectangle().map((p, i) => ({ ...p, p: 0.8, t: i * 10 }))
    const shape = recogniseShape(points)!
    expect(shape.points.every((p) => p.p === 0.8)).toBe(true)
    expect(shape.points[0]!.t).toBe(0)
    expect(shape.points[shape.points.length - 1]!.t).toBe((points.length - 1) * 10)
  })

  it('accepts a caller that is stricter, and refuses the same stroke', () => {
    expect(recogniseShape(roughRectangle(), { tolerance: 0.001 })).toBeNull()
  })

  it('reports how far the stroke strayed, so a caller can explain a refusal', () => {
    const shape = recogniseShape(roughRectangle())!
    expect(shape.deviation).toBeGreaterThan(0)
    expect(shape.deviation).toBeLessThanOrEqual(SHAPE_TOLERANCE * 100)
  })
})

describe('shapeHandles', () => {
  it('gives eight resize handles and one rotation handle', () => {
    const handles = shapeHandles({ minX: 0, minY: 0, maxX: 100, maxY: 50 })
    expect(handles).toHaveLength(9)
    expect(handles.map((h) => h.id)).toEqual(['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'rotate'])
    expect(handles[1]).toMatchObject({ x: 50, y: 0 })
    expect(handles.find((h) => h.id === 'rotate')!.y).toBeLessThan(0)
  })

  it('moves the handles out by the padding the caller asks for', () => {
    const [nw] = shapeHandles({ minX: 10, minY: 10, maxX: 30, maxY: 30 }, 4)
    expect(nw).toMatchObject({ x: 6, y: 6 })
  })
})

describe('constants', () => {
  it('uses the spec hold and tolerance', () => {
    expect(SHAPE_HOLD_MS).toBe(400)
    expect(SHAPE_TOLERANCE).toBe(0.15)
  })
})
