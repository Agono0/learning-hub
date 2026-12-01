/**
 * Notes a restored session carries (spec 08 file 29, AMB-2900 rules 5 to 7 and
 * AMB-2906 rule 7). What a reader of the record is told, and nothing more.
 */

export interface RestoredSession {
  /** Rule 7: a restored session is marked so the record does not mislead. */
  restored: true
  /** Rule 5: a scene that no longer exists falls back to the default, with a note. */
  scene: 'kept' | 'default'
  notes: string[]
}

/** Rule 5 and rule 7: the mark and the fallback note. */
export function restoredSession(input: { sceneExists: boolean }): RestoredSession {
  const scene = input.sceneExists ? 'kept' : 'default'
  const notes = ['This session was restored after the app closed.']
  if (scene === 'default')
    notes.push('That scene is no longer available. The default scene is playing.')
  return { restored: true, scene, notes }
}

/** Rule 6: dismissing the continue offer ends the session but keeps its record. */
export function dismissContinue(): { ended: true; recordKept: true } {
  return { ended: true, recordKept: true }
}

/** Rule 4: the closed time is away time, never session time. */
export function closedTimeIsAway(closedSeconds: number): {
  awaySeconds: number
  sessionSeconds: 0
} {
  return { awaySeconds: Math.max(0, closedSeconds), sessionSeconds: 0 }
}

/** AMB-2906 rule 7: interruptions switched off is a note on the record, never a warning. */
export function untrackedNote(autoPause: boolean): { kind: 'note'; text: string } | null {
  if (autoPause) return null
  return { kind: 'note', text: 'Interruptions were not tracked in this session.' }
}

/** AMB-2906 rule 6: a strict focus lock block keeps automatic pause on and offers no setting. */
export function autoPauseOffered(lockStrict: boolean): boolean {
  return !lockStrict
}
