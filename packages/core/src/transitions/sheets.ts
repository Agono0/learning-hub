/**
 * @file sheets.ts
 * @description How a sheet arrives, and how it can be dismissed without a gesture (spec 16.70 TRN-004).
 *
 * A sheet that slides the full height of the screen is a lot of movement for a small panel, and a sheet
 * that can only be dismissed by dragging is unusable for a reader who cannot drag. Both are cheap to
 * fix in one place: cap the distance, fade when motion is reduced, and always offer a button as well as
 * the gesture.
 */

/** A sheet never travels more than this (rule 1). */
export const SHEET_DISTANCE_CAP_PX = 24

/** The scrim behind a sheet, which is what tells the reader the rest of the screen is inactive (rule 4). */
export const SHEET_HAS_SCRIM = true

/** The distance a sheet travels, capped rather than scaled by the screen (rule 1). */
export function sheetDistance(requestedPx: number): number {
  return Math.min(SHEET_DISTANCE_CAP_PX, Math.max(0, Math.round(requestedPx)))
}

/**
 * How a sheet arrives (rule 2): the slide when motion is allowed, a fade when it is reduced, so the
 * sheet still appears rather than snapping without any cue about where it came from.
 */
export function sheetMotion(reducedMotion: boolean): 'slide' | 'fade' {
  return reducedMotion ? 'fade' : 'slide'
}

/**
 * The ways a sheet can be dismissed (rule 3). A gesture is never the only one: a reader using a switch,
 * a keyboard or a screen reader gets a button with the same effect.
 */
export function dismissalRoutes(): readonly ('gesture' | 'button' | 'escape')[] {
  return ['button', 'escape', 'gesture']
}
