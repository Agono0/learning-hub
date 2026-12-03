/**
 * Learning HUB: direction-aware horizontal interaction (spec 13 LAN-003/005).
 *
 * A right-to-left screen runs the other way: the arrow that moves "on" is the
 * left one, a drag to the right goes back, and a scroll strip starts at its
 * right edge. Every widget that maps a physical arrow, a pointer x or a scroll
 * offset to a position has to go through these rules, or Arabic users get a
 * control that moves the wrong way while looking correct.
 *
 * Pure display rules: nothing here reads the DOM or stores anything.
 */
import type { TextDirection } from './direction-rules'

export type HorizontalStep = 'forward' | 'backward'

/**
 * The logical step a physical arrow key means in this direction (LAN-003 rule
 * 5). Vertical keys and every other key return null: they never mirror.
 */
export function arrowStep(key: string, direction: TextDirection): HorizontalStep | null {
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return null
  const physicalForward = key === 'ArrowRight'
  const forward = direction === 'rtl' ? !physicalForward : physicalForward
  return forward ? 'forward' : 'backward'
}

/** Moves an index by a step, optionally wrapping. Empty collections keep -1. */
export function stepIndex(
  index: number,
  count: number,
  step: HorizontalStep,
  loop = true,
): number {
  if (count <= 0) return -1
  const delta = step === 'forward' ? 1 : -1
  if (index < 0) return step === 'forward' ? 0 : count - 1
  const next = index + delta
  if (loop) return (next + count) % count
  return Math.min(count - 1, Math.max(0, next))
}

/** The next index for a key event, or null when the key does not move horizontally. */
export function indexForKey(
  key: string,
  index: number,
  count: number,
  direction: TextDirection,
  loop = true,
): number | null {
  const step = arrowStep(key, direction)
  return step ? stepIndex(index, count, step, loop) : null
}

/** Home and End follow the reading order too: Home is the logical start. */
export function edgeIndex(key: string, count: number): number | null {
  if (count <= 0) return null
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}

/**
 * Where a pointer sits inside a track, as 0 (logical start) to 1 (logical end).
 * A left-to-right track measures from the left edge; a right-to-left track
 * measures from the right one, so the same drag means the same thing.
 */
export function pointerFraction(
  clientX: number,
  rect: { left: number; width: number },
  direction: TextDirection,
): number {
  if (rect.width <= 0) return 0
  const raw = (clientX - rect.left) / rect.width
  const fraction = direction === 'rtl' ? 1 - raw : raw
  return Math.min(1, Math.max(0, fraction))
}

/** A horizontal pointer movement in logical pixels: positive means "forward". */
export function logicalDelta(pixels: number, direction: TextDirection): number {
  return direction === 'rtl' ? -pixels : pixels
}

/**
 * How far a scroll container is from its logical start, 0 to 1. Browsers report
 * a right-to-left container either as negative offsets from 0 or as offsets from
 * a positive maximum, so the magnitude is what counts and the sign never does.
 */
export function scrollFraction(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
  direction: TextDirection,
): number {
  const max = scrollWidth - clientWidth
  if (max <= 0) return 0
  const fromStart = direction === 'rtl' ? Math.abs(scrollLeft) : scrollLeft
  return Math.min(1, Math.max(0, fromStart / max))
}

/** The scroll offset that puts a container at a logical fraction of its track. */
export function scrollOffsetFor(
  fraction: number,
  scrollWidth: number,
  clientWidth: number,
  direction: TextDirection,
): number {
  const max = Math.max(0, scrollWidth - clientWidth)
  const clamped = Math.min(1, Math.max(0, fraction))
  return direction === 'rtl' ? -clamped * max : clamped * max
}

/** True when the strip starts at its logical beginning (the "at start" fade is off). */
export function atLogicalStart(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
  direction: TextDirection,
): boolean {
  if (scrollWidth - clientWidth <= 0) return true
  return scrollFraction(scrollLeft, scrollWidth, clientWidth, direction) <= 0.001
}

/** True when the strip is at its logical end. */
export function atLogicalEnd(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
  direction: TextDirection,
): boolean {
  if (scrollWidth - clientWidth <= 0) return true
  return scrollFraction(scrollLeft, scrollWidth, clientWidth, direction) >= 0.999
}
