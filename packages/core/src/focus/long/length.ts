/**
 * Session length presets and custom lengths (spec 08 file 17, AMB-1700). A
 * short list plus one custom value, with the last used length preselected.
 */

/** Rule 1: the presets, and the custom range. */
export const LENGTH_PRESETS_MIN = [15, 25, 45, 60, 90] as const
export const MIN_CUSTOM_MINUTES = 5
export const MAX_CUSTOM_MINUTES = 180

/** Rule 3: above this, a single note about taking a break. */
export const BREAK_NOTE_ABOVE_MINUTES = 120

/** Rule 1 and rule 2: the length a new session starts with. */
export function initialLength(lastUsedMinutes: number | null): number {
  if (lastUsedMinutes === null) return 25
  return clampLength(lastUsedMinutes)
}

/** Rule 1: a length is either a preset or a custom value inside the range. */
export function lengthValid(minutes: number): boolean {
  if (!Number.isInteger(minutes)) return false
  if ((LENGTH_PRESETS_MIN as readonly number[]).includes(minutes)) return true
  return minutes >= MIN_CUSTOM_MINUTES && minutes <= MAX_CUSTOM_MINUTES
}

export function clampLength(minutes: number): number {
  const rounded = Math.round(minutes)
  if ((LENGTH_PRESETS_MIN as readonly number[]).includes(rounded)) return rounded
  return Math.min(Math.max(rounded, MIN_CUSTOM_MINUTES), MAX_CUSTOM_MINUTES)
}

/** Rule 3: one line, once per session, never blocking. */
export function breakNote(minutes: number, alreadyShown: boolean): string | null {
  if (alreadyShown || minutes <= BREAK_NOTE_ABOVE_MINUTES) return null
  return 'Long sessions work better with a break in them.'
}

/** Rule 5: a scene may carry its own length, and it wins when starting from the scene. */
export function lengthFor(sceneMinutes: number | null, chosenMinutes: number): number {
  if (sceneMinutes === null) return chosenMinutes
  return clampLength(sceneMinutes)
}

/** Rule 6: 90 minutes reads as 1 hour 30 minutes. */
export function lengthText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const hourText = `${hours} hour${hours === 1 ? '' : 's'}`
  return rest === 0 ? hourText : `${hourText} ${rest} min`
}

/** Rule 7: the length is fixed once the session runs. */
export function lengthChangeable(phase: 'draft' | 'running' | 'break' | 'ended'): boolean {
  return phase === 'draft'
}
