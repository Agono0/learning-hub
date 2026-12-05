/**
 * @file dynamic-type.ts
 * @description Text that scales with the operating system and does not clip (spec 16.42 DSP-002).
 *
 * A reader who has set the largest text size on their phone has usually done it because the default is
 * unreadable, and an app that caps the scale to keep its layout tidy has decided their reading is less
 * important than its grid. The layout has to give instead: one column, taller containers, and icons that
 * grow with the words beside them.
 *
 * This module is the arithmetic and the switch points. It does not style anything: it says what the
 * scale clamps to, when the layout has to become one column, and that a truncated line owes the reader
 * its full text on focus.
 */

/** The largest scale the app honours. Beyond it the operating system has already stopped growing text. */
export const MAX_TEXT_SCALE = 2

/** At or above this scale, a two column layout stops working and the screen goes to one column (rule 6). */
export const SINGLE_COLUMN_SCALE = 1.6

/** Below this width, a single column is the only honest layout whatever the scale. */
export const SINGLE_COLUMN_WIDTH_PX = 420

/** Keeps a scale inside what the app can honour, and never below one (rule 1). */
export function clampTextScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1
  return Math.min(MAX_TEXT_SCALE, Math.max(1, scale))
}

/**
 * A size in pixels for a scale (rule 1), rounded to a whole pixel so a scaled border or icon does not
 * land on a half pixel and blur.
 */
export function scaledPx(basePx: number, scale: number): number {
  return Math.max(0, Math.round(basePx * clampTextScale(scale)))
}

/** Icons beside text grow with it (rule 5), from the same clamped scale. */
export function iconSize(basePx: number, scale: number): number {
  return scaledPx(basePx, scale)
}

/** True when the layout has to become one column (rule 6). */
export function needsSingleColumn(scale: number, widthPx: number): boolean {
  return clampTextScale(scale) >= SINGLE_COLUMN_SCALE || widthPx < SINGLE_COLUMN_WIDTH_PX
}

/**
 * True when a truncated line must show its full text on focus (rule 4). Always: truncation is a layout
 * decision, and the reader is entitled to the sentence they were given.
 */
export function revealsFullTextOnFocus(truncated: boolean): boolean {
  return truncated
}
