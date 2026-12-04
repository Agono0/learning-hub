/**
 * Zoom and pan for a fixed-layout page, and which spreads to load ahead (spec 18/25 EPB-004).
 *
 * A fixed page cannot reflow, so a small screen has one way to make it readable: zoom into it. This module is the pure
 * math for that, kept out of the component so it can be tested without a DOM.
 *
 * Pan offsets are in **physical** pixels, measured from the centre of the viewport, and never mirror. Direction only
 * matters for which spread is next, and that is `reader-fixed.ts`; what a finger does on a screen is the same in an
 * RTL book as in an LTR one.
 */

import type { BookDirection } from './reader-direction'
import { clampPage } from './reader-fixed'

export const PAGE_MIN_ZOOM = 1
export const PAGE_MAX_ZOOM = 4
/** The zoom a double tap goes to from the fitted view. */
export const DOUBLE_TAP_ZOOM = 2

export interface ZoomBox {
  width: number
  height: number
}

export interface ZoomPoint {
  x: number
  y: number
}

export interface ZoomState {
  scale: number
  /** Offset of the page centre from the viewport centre, in physical pixels. */
  offset: ZoomPoint
}

export const FIT_VIEW: ZoomState = { scale: PAGE_MIN_ZOOM, offset: { x: 0, y: 0 } }

function finite(n: number, fallback: number): number {
  return Number.isFinite(n) ? n : fallback
}

export function clampScale(scale: number): number {
  return Math.max(PAGE_MIN_ZOOM, Math.min(PAGE_MAX_ZOOM, finite(scale, PAGE_MIN_ZOOM)))
}

/**
 * Keep the page covering the viewport on any axis where it is larger than the viewport, and centred on any axis where
 * it is smaller. A page can never be dragged off-screen, and a fitted page cannot be moved at all.
 */
export function clampOffset(
  offset: ZoomPoint,
  scale: number,
  page: ZoomBox,
  viewport: ZoomBox,
): ZoomPoint {
  const s = clampScale(scale)
  const axis = (value: number, pageLen: number, viewLen: number) => {
    const over = (pageLen * s - viewLen) / 2
    if (!(over > 0)) return 0
    return Math.max(-over, Math.min(over, finite(value, 0)))
  }
  return {
    x: axis(offset.x, page.width, viewport.width),
    y: axis(offset.y, page.height, viewport.height),
  }
}

/**
 * Zoom to `nextScale` keeping the page point under `focal` (viewport pixels from the viewport centre) where it is.
 * This is what makes a pinch feel anchored to the fingers rather than to the page centre.
 */
export function zoomAt(
  state: ZoomState,
  nextScale: number,
  focal: ZoomPoint,
  page: ZoomBox,
  viewport: ZoomBox,
): ZoomState {
  const scale = clampScale(nextScale)
  if (scale === PAGE_MIN_ZOOM) return FIT_VIEW
  const ratio = scale / state.scale
  const offset = {
    x: focal.x - (focal.x - state.offset.x) * ratio,
    y: focal.y - (focal.y - state.offset.y) * ratio,
  }
  return { scale, offset: clampOffset(offset, scale, page, viewport) }
}

/** A double tap zooms in on the tap, or returns to the fitted view when already zoomed. */
export function toggleZoom(
  state: ZoomState,
  focal: ZoomPoint,
  page: ZoomBox,
  viewport: ZoomBox,
): ZoomState {
  if (state.scale > PAGE_MIN_ZOOM) return FIT_VIEW
  return zoomAt(state, DOUBLE_TAP_ZOOM, focal, page, viewport)
}

export function panBy(
  state: ZoomState,
  delta: ZoomPoint,
  page: ZoomBox,
  viewport: ZoomBox,
): ZoomState {
  if (state.scale <= PAGE_MIN_ZOOM) return state
  const offset = { x: state.offset.x + finite(delta.x, 0), y: state.offset.y + finite(delta.y, 0) }
  return { scale: state.scale, offset: clampOffset(offset, state.scale, page, viewport) }
}

/** The scale a two-finger pinch asks for: the start scale times how much the finger distance changed. */
export function pinchScale(startScale: number, startDistance: number, distance: number): number {
  if (!(startDistance > 0)) return clampScale(startScale)
  return clampScale(startScale * (distance / startDistance))
}

/**
 * Whether a horizontal swipe should turn the page. While zoomed in, a swipe pans, so it turns the page only when the
 * page is already against the edge the swipe is pushing past. Fitted, every swipe turns.
 */
export function swipeTurnsPage(
  state: ZoomState,
  deltaX: number,
  page: ZoomBox,
  viewport: ZoomBox,
): boolean {
  if (state.scale <= PAGE_MIN_ZOOM) return true
  const over = (page.width * state.scale - viewport.width) / 2
  if (!(over > 0)) return true
  // Dragging right (deltaX > 0) moves the page right; it is at its left edge when the offset is at +over.
  if (deltaX > 0) return state.offset.x >= over
  if (deltaX < 0) return state.offset.x <= -over
  return false
}

/** The turn a physical swipe means. Dragging right reveals what is to the left, which is "next" only in an RTL book. */
export function swipeDirection(
  direction: BookDirection,
  deltaX: number,
): 'next' | 'previous' | null {
  if (!deltaX) return null
  const towardsRight = deltaX > 0
  return (direction === 'rtl') === towardsRight ? 'next' : 'previous'
}

/**
 * The page indexes to load ahead of the current one, nearest first. The next page in reading order is always first,
 * because that is the likely turn; the previous page follows, since a back-turn is the common second move.
 */
export function prefetchPages(index: number, count: number, ahead = 2, behind = 1): number[] {
  if (count <= 0) return []
  const at = clampPage(index, count)
  const out: number[] = []
  const add = (n: number) => {
    if (n >= 0 && n < count && n !== at && !out.includes(n)) out.push(n)
  }
  for (let i = 1; i <= Math.max(0, ahead); i++) add(at + i)
  for (let i = 1; i <= Math.max(0, behind); i++) add(at - i)
  return out
}
