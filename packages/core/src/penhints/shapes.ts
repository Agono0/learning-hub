/**
 * HNG-003: hold to snap a drawn stroke to a line, a rectangle or a circle, with
 * undo. The snap is offered only after the hold time, and only when the stroke
 * is close enough to the shape to be that shape rather than a scribble.
 */
export type SnapShape = 'line' | 'rectangle' | 'circle'

export interface Point {
  x: number
  y: number
}

export interface SnapConfig {
  enabled: boolean
  /** How long the pen must stay still before the snap is offered. */
  holdMs: number
}

export const SNAP_DEFAULT: SnapConfig = { enabled: true, holdMs: 400 }

export const SHAPES: SnapShape[] = ['line', 'rectangle', 'circle']

export interface SnapResult {
  shape: SnapShape | null
  /** The stroke before the snap, so undo has something to restore. */
  previous: Point[]
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function pathLength(points: Point[]): number {
  let total = 0
  for (let i = 1; i < points.length; i += 1) total += distance(points[i - 1]!, points[i]!)
  return total
}

function isClosed(points: Point[], tolerance: number): boolean {
  return points.length > 3 && distance(points[0]!, points.at(-1)!) <= tolerance
}

export function snapShape(
  points: Point[],
  elapsedMs: number,
  config: SnapConfig = SNAP_DEFAULT,
): SnapResult {
  const previous = points.map((p) => ({ ...p }))
  if (!config.enabled || points.length < 2) return { shape: null, previous }
  if (elapsedMs < config.holdMs) return { shape: null, previous }

  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const width = Math.max(...xs) - Math.min(...xs)
  const height = Math.max(...ys) - Math.min(...ys)
  const span = Math.max(width, height)
  if (span <= 0) return { shape: null, previous }

  const straightness = span / Math.max(pathLength(points), 1e-9)
  const closed = isClosed(points, span * 0.25)

  // A closed stroke is told apart by how much path it used to enclose its own
  // box: a rectangle walks the box perimeter, a circle walks about 0.79 of it.
  // Counting points near the corners does not work, because a circle touches
  // the box at the middle of every side and looks like four corners.
  if (closed) {
    const boxPerimeter = 2 * (width + height)
    const ratio = pathLength(points) / Math.max(boxPerimeter, 1e-9)
    return { shape: ratio > 0.9 ? 'rectangle' : 'circle', previous }
  }

  if (straightness > 0.9) return { shape: 'line', previous }
  return { shape: null, previous }
}

/** Undo puts the drawn stroke back exactly as it was, whatever a stroke carries on a point. */
export function undoSnape<T extends Point>(previous: readonly T[]): T[] {
  return previous.map((p) => ({ ...p }))
}
