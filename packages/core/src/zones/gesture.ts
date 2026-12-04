/**
 * The pointer gestures behind region marking, in page fractions (ZNE-001 rules 3 and 5, ZNE-008 rules 3 and 4).
 *
 * The screen turns a pointer position into a fraction of the page and hands it here, so the same drag marks
 * the same rectangle whatever size the page is drawn at. Nothing here reads the DOM.
 */
import { clampRect } from './mark'
import type { RegionRect } from './types'

export interface Fraction {
  x: number
  y: number
}

/** A pointer position in a box, as fractions of that box, held inside 0 to 1. A box with no size gives the origin. */
export function toFraction(
  point: { clientX: number; clientY: number },
  box: { left: number; top: number; width: number; height: number },
): Fraction {
  if (!(box.width > 0) || !(box.height > 0)) return { x: 0, y: 0 }
  const f = (v: number) => Math.min(1, Math.max(0, v))
  return {
    x: f((point.clientX - box.left) / box.width),
    y: f((point.clientY - box.top) / box.height),
  }
}

/** The rectangle between where a drag started and where it is now, whichever corner it started from. */
export function rectFromDrag(a: Fraction, b: Fraction): RegionRect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  }
}

/** Moving a region by a drag: the origin clamps at the edge and the size stays (ZNE-008 rule 3). */
export function moveRectBy(origin: RegionRect, dx: number, dy: number): RegionRect {
  return clampRect({ ...origin, x: origin.x + dx, y: origin.y + dy })
}

/** Resizing from the far corner by a drag: the origin stays, the size follows the pointer and stops at the edge. */
export function resizeRectBy(origin: RegionRect, dw: number, dh: number): RegionRect {
  const w = Math.min(1 - origin.x, Math.max(0.01, origin.w + dw))
  const h = Math.min(1 - origin.y, Math.max(0.01, origin.h + dh))
  return { x: origin.x, y: origin.y, w, h }
}

/** The arrow keys the region editor listens to, mapped to the `nudgeRegion` names. */
export function arrowKeyOf(key: string): 'left' | 'right' | 'up' | 'down' | null {
  switch (key) {
    case 'ArrowLeft':
      return 'left'
    case 'ArrowRight':
      return 'right'
    case 'ArrowUp':
      return 'up'
    case 'ArrowDown':
      return 'down'
    default:
      return null
  }
}

/**
 * A page-wide size in page units turned into fractions for the suggester. Strokes are stored in page units;
 * regions are stored in fractions, so the conversion happens exactly once, here.
 */
export function strokesToFractions(
  strokes: readonly { points: readonly Fraction[] }[],
  size: { width: number; height: number },
): { points: Fraction[] }[] {
  if (!(size.width > 0) || !(size.height > 0)) return []
  return strokes.map((s) => ({
    points: s.points.map((p) => ({ x: p.x / size.width, y: p.y / size.height })),
  }))
}
