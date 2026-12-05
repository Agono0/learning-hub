/**
 * @file review-heatmap-strip.ts
 * @description Scroll geometry for the year strip of the review heatmap (ReviewHeatmap.tsx). Pure
 * functions with no DOM: the component reads scrollLeft, scrollWidth and clientWidth, and passes
 * the numbers in.
 *
 * Engines disagree about the sign of scrollLeft in a right-to-left box. Modern ones count negative
 * from the start edge (0 is the oldest column, -max the newest); older ones count positive from the
 * physical left edge (0 is the newest column, max the oldest). The strip opens on its newest column
 * and fades each side that still hides columns, so both answers come from this one module.
 */

/** Which sign convention the strip's scroll container uses. */
export type StripScrollMode = 'ltr' | 'rtl-negative' | 'rtl-positive'

/** Sub-pixel slack: a scroll position within this many px of a stop counts as at that stop. */
export const STRIP_SLOP_PX = 1

/** How far the edge fade reaches into the strip, in px. */
export const STRIP_FADE_PX = 24

export interface StripEdges {
  /** Columns are hidden past the oldest end (the start edge). */
  hiddenOlder: boolean
  /** Columns are hidden past the newest end (the end edge). */
  hiddenNewer: boolean
  /** The strip is wider than its box at all. */
  overflows: boolean
}

/** Distance from the oldest end: 0 at the oldest column, `max` at the newest. */
export function offsetFromOldest(mode: StripScrollMode, scrollLeft: number, max: number): number {
  if (mode === 'ltr') return scrollLeft
  if (mode === 'rtl-negative') return -scrollLeft
  return max - scrollLeft
}

/** The scrollLeft value that shows the newest column in this mode. */
export function newestScrollLeft(mode: StripScrollMode, max: number): number {
  if (mode === 'ltr') return max
  if (mode === 'rtl-negative') return -max
  return 0
}

/** Which ends of the strip still hide columns, given where the strip is scrolled now. */
export function stripEdges(mode: StripScrollMode, scrollLeft: number, max: number): StripEdges {
  if (max <= STRIP_SLOP_PX) return { hiddenOlder: false, hiddenNewer: false, overflows: false }
  const offset = offsetFromOldest(mode, scrollLeft, max)
  return {
    hiddenOlder: offset > STRIP_SLOP_PX,
    hiddenNewer: offset < max - STRIP_SLOP_PX,
    overflows: true,
  }
}

/**
 * Maps the logical ends onto the physical sides of the box. Older is on the left in an LTR box
 * and on the right in an RTL one, so the same hidden columns fade on different sides per direction.
 */
export function stripFadeSides(
  rtl: boolean,
  edges: StripEdges,
): { left: boolean; right: boolean } {
  const olderOnLeft = !rtl
  return {
    left: olderOnLeft ? edges.hiddenOlder : edges.hiddenNewer,
    right: olderOnLeft ? edges.hiddenNewer : edges.hiddenOlder,
  }
}

/** A CSS mask that fades the given physical sides; undefined when neither side hides anything. */
export function stripMask(sides: { left: boolean; right: boolean }): string | undefined {
  const fade = `${STRIP_FADE_PX}px`
  if (sides.left && sides.right) {
    return `linear-gradient(to right, transparent, #000 ${fade}, #000 calc(100% - ${fade}), transparent)`
  }
  if (sides.left) return `linear-gradient(to right, transparent, #000 ${fade})`
  if (sides.right) return `linear-gradient(to right, #000 calc(100% - ${fade}), transparent)`
  return undefined
}
