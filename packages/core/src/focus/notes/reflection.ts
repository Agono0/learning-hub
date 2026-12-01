/**
 * The end of session reflection, and it being optional (spec 08 file 26,
 * AMB-2601). One field, one skip, once per session, and nothing recorded when
 * it is skipped.
 */

/** Rule 7: no input for this long and the prompt saves nothing. */
export const REFLECTION_TIMEOUT_SECONDS = 60

export interface ReflectionState {
  shown: boolean
  saved: string | null
  skipRecorded: boolean
}

/** Rules 1, 2 and 5: one field, a first class skip, and no rating anywhere. */
export function promptShape(): { fields: 1; skipIsFirstClass: true; asksForRating: false } {
  return { fields: 1, skipIsFirstClass: true, asksForRating: false }
}

/** Rule 3: once per session, even when the screen is reopened. */
export function shouldShow(input: { enabled: boolean; alreadyShownThisSession: boolean }): boolean {
  if (!input.enabled) return false
  return !input.alreadyShownThisSession
}

/** Rule 2: skipping records nothing, not even that it was skipped. */
export function skip(): ReflectionState {
  return { shown: true, saved: null, skipRecorded: false }
}

/** Rule 7: the timeout dismisses and saves nothing. */
export function afterTimeout(elapsedSeconds: number): { dismissed: boolean; saved: string | null } {
  if (elapsedSeconds < REFLECTION_TIMEOUT_SECONDS) return { dismissed: false, saved: null }
  return { dismissed: true, saved: null }
}

/** Rule 4: reflections off means never asked again. */
export function whenDisabled(): { shown: false; asksAgain: false } {
  return { shown: false, asksAgain: false }
}

/** Rule 6: the reflection never touches the record, the stats or a streak. */
export function affectsRecord(): false {
  return false
}
