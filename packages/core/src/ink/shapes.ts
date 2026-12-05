/**
 * Shape recognition for ink (spec 18.01, INK-003).
 *
 * A learner draws a rough box or circle and, after holding still for 400 ms, gets a clean shape. The
 * promise that matters is rule 2: recognition is a 15 percent tolerance on the shape's own size, and
 * beyond that it refuses and the freehand stroke stays exactly as drawn. A recogniser that "tidies" a
 * deliberate squiggle into a rectangle is worse than no recogniser, because it edits the learner's hand.
 *
 * Everything here is pure geometry over page-unit points: no canvas, no DOM, no clock. The pad decides
 * when a hold happened and what to draw; this module decides whether the points are a shape at all, and
 * what the clean points are.
 *
 * Two choices worth stating:
 *
 *  - Closed shapes are recognised from their bounding box, because that is what a person means by "a
 *    box": a rough rectangle is a stroke that stays near its own box, and a rough ellipse is one that
 *    stays near the ellipse inscribed in it. Open strokes are compared with the straight line between
 *    their ends.
 *  - A triangle is a closed stroke whose simplified corner count is three. The simplification tolerance
 *    is the same 15 percent, so a rounded blob does not simplify to three corners by accident.
 */
import type { InkPoint } from './index'

/** The shapes this recogniser produces (INK-003 rule 1). */
export type ShapeKind = 'line' | 'rectangle' | 'ellipse' | 'triangle'

/** The default hold before a stroke is considered a shape (INK-003 rule 1). */
export const SHAPE_HOLD_MS = 400

/** How far off the ideal a stroke may be, as a fraction of the shape's own size (INK-003 rule 2). */
export const SHAPE_TOLERANCE = 0.15

/** Below this many page units across, a stroke is a dot or a slip, not a shape. */
export const SHAPE_MIN_SIZE = 8

export interface ShapeBounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export interface RecognisedShape {
  kind: ShapeKind
  /** The clean points, ready to store as a `kind: 'shape'` stroke. */
  points: InkPoint[]
  /** The box the shape was recognised in, for handles and for the undo description. */
  bounds: ShapeBounds
  /** How far the original stroke strayed, in page units, so a caller can show why it refused. */
  deviation: number
}

export interface RecogniseOptions {
  /** Overrides `SHAPE_TOLERANCE`; a caller may be stricter, never looser than the spec. */
  tolerance?: number
  /** Overrides `SHAPE_MIN_SIZE`. */
  minSize?: number
}

type Point2 = { x: number; y: number }

function boundsOf(points: readonly Point2[]): ShapeBounds {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  return { minX, minY, maxX, maxY }
}

function distance(a: Point2, b: Point2): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Distance from a point to a segment. */
function distanceToSegment(p: Point2, a: Point2, b: Point2): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return distance(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/**
 * Sample along the stroke, so a test measures the line between two points and not only the points.
 *
 * Without this a triangle reads as a rectangle: its three corners all sit on its own bounding box, so a
 * points-only comparison finds no deviation at all and the box wins. What separates them is the diagonal
 * edges, which only exist between the samples.
 */
function densify(points: readonly Point2[], step = 2): Point2[] {
  if (points.length < 2) return [...points]
  const out: Point2[] = [points[0]!]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    const length = distance(a, b)
    const parts = Math.max(1, Math.ceil(length / step))
    for (let k = 1; k <= parts; k++) {
      out.push({ x: a.x + ((b.x - a.x) * k) / parts, y: a.y + ((b.y - a.y) * k) / parts })
    }
  }
  return out
}

/** How far the stroke strays from the straight line between its ends. */
function lineDeviation(points: readonly Point2[]): number {
  const first = points[0]!
  const last = points[points.length - 1]!
  let worst = 0
  for (const p of points) worst = Math.max(worst, distanceToSegment(p, first, last))
  return worst
}

/** How far the stroke strays from its own bounding box outline. */
function rectangleDeviation(points: readonly Point2[], box: ShapeBounds): number {
  const corners: Point2[] = [
    { x: box.minX, y: box.minY },
    { x: box.maxX, y: box.minY },
    { x: box.maxX, y: box.maxY },
    { x: box.minX, y: box.maxY },
  ]
  let worst = 0
  for (const p of points) {
    let nearest = Infinity
    for (let i = 0; i < 4; i++) {
      nearest = Math.min(nearest, distanceToSegment(p, corners[i]!, corners[(i + 1) % 4]!))
    }
    worst = Math.max(worst, nearest)
  }
  return worst
}

/** How far the stroke strays from the ellipse inscribed in its bounding box, in page units. */
function ellipseDeviation(points: readonly Point2[], box: ShapeBounds): number {
  const rx = (box.maxX - box.minX) / 2
  const ry = (box.maxY - box.minY) / 2
  if (rx <= 0 || ry <= 0) return Infinity
  const cx = box.minX + rx
  const cy = box.minY + ry
  const scale = Math.min(rx, ry)
  let worst = 0
  for (const p of points) {
    const r = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry)
    // Radial error in page units: how far the point sits off the ellipse along its own direction.
    worst = Math.max(worst, Math.abs(r - 1) * scale)
  }
  return worst
}

/** Douglas-Peucker: the corners a stroke is willing to be reduced to. */
function simplify(points: readonly Point2[], epsilon: number): Point2[] {
  if (points.length < 3) return [...points]
  const first = points[0]!
  const last = points[points.length - 1]!
  let index = -1
  let worst = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = distanceToSegment(points[i]!, first, last)
    if (d > worst) {
      worst = d
      index = i
    }
  }
  if (worst <= epsilon || index === -1) return [first, last]
  const left = simplify(points.slice(0, index + 1), epsilon)
  const right = simplify(points.slice(index), epsilon)
  return [...left.slice(0, -1), ...right]
}

/** Sample the ellipse inscribed in a box, so a stored shape has drawable points. */
function ellipsePoints(box: ShapeBounds, samples = 64): Point2[] {
  const rx = (box.maxX - box.minX) / 2
  const ry = (box.maxY - box.minY) / 2
  const cx = box.minX + rx
  const cy = box.minY + ry
  const out: Point2[] = []
  for (let i = 0; i <= samples; i++) {
    const angle = (i / samples) * Math.PI * 2
    out.push({ x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) })
  }
  return out
}

/** The clean outline for a kind and a box (a triangle uses its box's three corners). */
function outlineFor(kind: ShapeKind, box: ShapeBounds, triangle?: Point2[]): Point2[] {
  switch (kind) {
    case 'line':
      return [
        { x: box.minX, y: box.minY },
        { x: box.maxX, y: box.maxY },
      ]
    case 'rectangle':
      return [
        { x: box.minX, y: box.minY },
        { x: box.maxX, y: box.minY },
        { x: box.maxX, y: box.maxY },
        { x: box.minX, y: box.maxY },
        { x: box.minX, y: box.minY },
      ]
    case 'ellipse':
      return ellipsePoints(box)
    case 'triangle':
      return triangle ? [...triangle, triangle[0]!] : []
  }
}

/** Keep each point's pressure and time so the clean shape draws like ink, not like a wire. */
function withTiming(points: readonly Point2[], source: readonly InkPoint[]): InkPoint[] {
  const first = source[0]
  const last = source[source.length - 1]
  const startT = first?.t ?? 0
  const endT = last?.t ?? startT
  const span = Math.max(1, points.length - 1)
  return points.map((p, i) => ({
    x: p.x,
    y: p.y,
    // A clean shape has no hand pressure to preserve: use the pen's own, not zero.
    p: first?.p ?? 0.5,
    t: Math.round(startT + ((endT - startT) * i) / span),
  }))
}

/**
 * Recognise a stroke as a shape, or refuse. `null` means "leave the learner's stroke alone".
 */
export function recogniseShape(
  points: readonly InkPoint[],
  options: RecogniseOptions = {},
): RecognisedShape | null {
  if (points.length < 2) return null
  const tolerance = options.tolerance ?? SHAPE_TOLERANCE
  const minSize = options.minSize ?? SHAPE_MIN_SIZE
  const box = boundsOf(points)
  const width = box.maxX - box.minX
  const height = box.maxY - box.minY
  const size = Math.max(width, height)
  if (size < minSize) return null
  const allowed = tolerance * size

  const first = points[0]!
  const last = points[points.length - 1]!
  const closed = distance(first, last) <= Math.max(allowed, size * 0.25)

  if (!closed) {
    const deviation = lineDeviation(points)
    if (deviation > allowed) return null
    // The clean line runs between the stroke's real ends, not the box corners.
    const clean = [first, last]
    return {
      kind: 'line',
      points: withTiming(clean, points),
      bounds: box,
      deviation,
    }
  }

  const sampled = densify(points)
  const candidates: { kind: ShapeKind; deviation: number; triangle?: Point2[] }[] = []
  candidates.push({ kind: 'rectangle', deviation: rectangleDeviation(sampled, box) })
  candidates.push({ kind: 'ellipse', deviation: ellipseDeviation(sampled, box) })

  // A triangle is a closed stroke that reduces to three corners within the same tolerance.
  const corners = simplify([...points, first], allowed)
  const distinct = corners.slice(0, -1).filter((p, i, list) => {
    return !list.slice(0, i).some((other) => distance(other, p) <= allowed)
  })
  if (distinct.length === 3) {
    const triangleDeviation = Math.max(
      ...sampled.map((p) => {
        let nearest = Infinity
        for (let i = 0; i < 3; i++) {
          nearest = Math.min(nearest, distanceToSegment(p, distinct[i]!, distinct[(i + 1) % 3]!))
        }
        return nearest
      }),
    )
    candidates.push({ kind: 'triangle', deviation: triangleDeviation, triangle: distinct })
  }

  const best = candidates
    .filter((c) => c.deviation <= allowed)
    .sort((a, b) => a.deviation - b.deviation)[0]
  if (!best) return null

  const outline = outlineFor(best.kind, box, best.triangle)
  if (outline.length < 2) return null
  return {
    kind: best.kind,
    points: withTiming(outline, points),
    bounds: box,
    deviation: best.deviation,
  }
}

/** Where the eight resize handles and the rotation handle sit for a shape (INK-003 rule 4). */
export interface ShapeHandle {
  id: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate'
  x: number
  y: number
}

export function shapeHandles(box: ShapeBounds, padding = 0): ShapeHandle[] {
  const minX = box.minX - padding
  const minY = box.minY - padding
  const maxX = box.maxX + padding
  const maxY = box.maxY + padding
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2
  return [
    { id: 'nw', x: minX, y: minY },
    { id: 'n', x: midX, y: minY },
    { id: 'ne', x: maxX, y: minY },
    { id: 'e', x: maxX, y: midY },
    { id: 'se', x: maxX, y: maxY },
    { id: 's', x: midX, y: maxY },
    { id: 'sw', x: minX, y: maxY },
    { id: 'w', x: minX, y: midY },
    // Above the top edge, on the box's own vertical, so the handle never sits on a corner.
    { id: 'rotate', x: midX, y: minY - Math.max(24, (maxY - minY) * 0.15) },
  ]
}
