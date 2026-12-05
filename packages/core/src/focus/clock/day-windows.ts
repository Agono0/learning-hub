/**
 * Time of day as a scene hint (spec 08 file 30, AMB-3001). Four windows the
 * user sets, never derived from the sun or the season.
 */

export type DayWindow = 'morning' | 'afternoon' | 'evening' | 'night'

/** Rule 1: the default boundaries, in local hours. */
export const DEFAULT_BOUNDARIES = { morning: 5, afternoon: 12, evening: 17, night: 21 } as const

export interface Boundaries {
  morning: number
  afternoon: number
  evening: number
  night: number
}

/** Rule 1: the window a local hour falls in, with night wrapping past midnight. */
export function windowFor(hour: number, boundaries: Boundaries = DEFAULT_BOUNDARIES): DayWindow {
  const h = ((Math.floor(hour) % 24) + 24) % 24
  if (h >= boundaries.morning && h < boundaries.afternoon) return 'morning'
  if (h >= boundaries.afternoon && h < boundaries.evening) return 'afternoon'
  if (h >= boundaries.evening && h < boundaries.night) return 'evening'
  return 'night'
}

/** Rule 2: the boundaries are the user's and editable in one place. */
export function boundariesValid(boundaries: Boundaries): boolean {
  const values = [boundaries.morning, boundaries.afternoon, boundaries.evening, boundaries.night]
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 23)) return false
  return new Set(values).size === 4
}

/** Rule 3: a scene without variants renders the same at any hour. */
export function sceneVariant(sceneSupportsVariants: boolean, window: DayWindow): DayWindow | null {
  return sceneSupportsVariants ? window : null
}

/** Rule 4: a window change uses the standard scene transition. */
export function windowChangeTransition(): 'crossfade' {
  return 'crossfade'
}

/** Rule 5 and rule 6: local only, and a wrong device clock is not corrected or questioned. */
export function timeOfDayIsLocal(): true {
  return true
}

export function correctsDeviceTime(): false {
  return false
}

/** Rule 7: the window never touches the timer, the record or the break rhythm. */
export function affectsSession(): false {
  return false
}
