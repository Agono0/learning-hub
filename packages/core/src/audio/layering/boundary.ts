/**
 * Layering across a session boundary (spec 08 file 32, AMB-204). Fades in at
 * start, keeps the base bed on a break, and leaves no stuck layer.
 */

/** Rule 2 and 3: the break bed is this far down, and resume fades back. */
export const BREAK_BED_DB = -6
export const RESUME_FADE_MS = 800
export const START_FADE_MS = 1000
export const END_FADE_MS = 1000

/** Rule 1: every layer fades in together at the start. */
export function atStart(layerCount: number): { fadesIn: number; ms: number } {
  return { fadesIn: layerCount, ms: START_FADE_MS }
}

/** Rule 2: the base bed stays, six decibels lower, unless the user chose otherwise. */
export function atBreak(input: { userChoice: 'base-only' | 'all' | 'silent' | null }): {
  baseDb: number | null
  otherLayers: 'faded-out'
} {
  const choice = input.userChoice ?? 'base-only'
  if (choice === 'silent') return { baseDb: null, otherLayers: 'faded-out' }
  if (choice === 'all') return { baseDb: 0, otherLayers: 'faded-out' }
  return { baseDb: BREAK_BED_DB, otherLayers: 'faded-out' }
}

/** Rule 3: resume restores the previous gains with a fade. */
export function onResume(previousGains: number[]): { gains: number[]; ms: number } {
  return { gains: [...previousGains], ms: RESUME_FADE_MS }
}

/** Rules 4 and 5: a one second fade at the end, and no fade when the app closed. */
export function atEnd(input: { appClosed: boolean }): { fadeMs: number; layerContinues: false } {
  return { fadeMs: input.appClosed ? 0 : END_FADE_MS, layerContinues: false }
}

/** Rule 6: layer state is not carried between sessions unless the default was saved. */
export function carriedBetweenSessions(savedAsDefault: boolean): boolean {
  return savedAsDefault
}

/** Rule 7: the break panel states which layers will play. */
export function breakPanelLine(choice: 'base-only' | 'all' | 'silent'): string {
  if (choice === 'silent') return 'Nothing plays during a break.'
  if (choice === 'all') return 'Every layer keeps playing during a break.'
  return 'Only the base bed plays during a break, six decibels lower.'
}
