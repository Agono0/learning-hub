/**
 * @file safe-area.ts
 * @description Keeping content out of notches, cutouts and system bars (spec 16.42 DSP-001).
 *
 * A phone with a cutout, a tablet with rounded corners and a foldable with a hinge all describe their
 * unsafe edges as insets. Content that ignores them loses its first line under a camera and its last
 * line under the home bar, and a background that respects them leaves a stripe of nothing at the edge
 * of the screen.
 *
 * This module is the arithmetic: what the content pads by, what the background is allowed to cover,
 * which side a landscape cutout is on, how a hinge pushes content, and what a full screen reading mode
 * owes the reader so they can get back.
 */

/** The four unsafe edges, in pixels. */
export interface Insets {
  top: number
  right: number
  bottom: number
  left: number
}

/** Backgrounds extend under the bars and the cutout; only the content is padded (rule 2). */
export const BACKGROUND_EXTENDS = true

/** No insets at all, which is what a device without a cutout reports. */
export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 }

/**
 * The padding content takes (rules 1 and 5). In full screen reading the bars are hidden, so the top and
 * bottom padding goes with them, but the sides stay: a landscape cutout is still a cutout.
 */
export function contentPadding(insets: Insets, options: { fullScreen?: boolean } = {}): Insets {
  const fullScreen = options.fullScreen === true
  return {
    top: fullScreen ? 0 : insets.top,
    bottom: fullScreen ? 0 : insets.bottom,
    left: insets.left,
    right: insets.right,
  }
}

/**
 * True when a full screen mode must show a way back (rule 5). It always does: a reading mode that
 * hides the bars and offers no exit is a trap, however beautiful the page is.
 */
export function showsExitAffordance(fullScreen: boolean): boolean {
  return fullScreen
}

/**
 * The side a landscape cutout sits on (rule 3): the larger of the two side insets, or null when the
 * device has no cutout on either side.
 */
export function landscapeCutoutSide(insets: Insets): 'left' | 'right' | null {
  if (insets.left === insets.right) return null
  return insets.left > insets.right ? 'left' : 'right'
}

/**
 * Pushes content clear of a foldable's hinge (rule 4): the hinge is not an edge, so it cannot be padded
 * with a single inset, it splits the two halves and the content stays on one side of it.
 */
export function avoidHinge(
  insets: Insets,
  hinge: { width: number; side: 'left' | 'right' } | null,
): Insets {
  if (hinge === null) return insets
  const width = Math.max(0, hinge.width)
  return hinge.side === 'left'
    ? { ...insets, left: insets.left + width }
    : { ...insets, right: insets.right + width }
}
