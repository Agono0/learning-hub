/**
 * Motion in shared and public spaces (spec 08 file 28, AMB-2805). A display
 * other people can see keeps the calmest motion the scene allows, and a
 * public space shows a still frame.
 */

export type DisplayMode = 'personal' | 'shared' | 'public'

/** Rule 1 and rule 4: shared uses the lowest motion, public is still. */
export function motionFor(mode: DisplayMode): 'normal' | 'lowest' | 'still' {
  if (mode === 'public') return 'still'
  if (mode === 'shared') return 'lowest'
  return 'normal'
}

/** Rule 2: a brightness change faster than one per second is never allowed on a shared display. */
export const MAX_BRIGHTNESS_CHANGES_PER_SECOND = 1

export function brightnessChangeAllowed(perSecond: number, mode: DisplayMode = 'shared'): boolean {
  if (mode === 'personal') return true
  return perSecond > 0 && perSecond <= MAX_BRIGHTNESS_CHANGES_PER_SECOND
}

/** Rule 2: no flash and no strobe on a shared display, whatever the scene asks for. */
export function effectAllowed(
  effect: 'flash' | 'strobe' | 'fade',
  mode: DisplayMode = 'shared',
): boolean {
  if (mode === 'personal') return true
  return effect === 'fade'
}

/** Rule 3: a countdown on a shared display changes at most once a minute. */
export function countdownChangesAllowed(perMinute: number): boolean {
  return perMinute >= 0 && perMinute <= 1
}

/** Rule 5: motion settings belong to the display, not to the person using it. */
export function settingsKey(displayId: string): string {
  return `display:${displayId}:motion`
}

/** Rule 6: leaving shared mode restores normal motion at the next scene change. */
export function restoreTiming(): 'next-scene-change' {
  return 'next-scene-change'
}

/** Rule 7: nothing on a shared display moves in response to a person's activity. */
export function activityMotionAllowed(mode: DisplayMode): boolean {
  return mode === 'personal'
}
