/**
 * What each person keeps private (spec 08 file 36, AMB-3401). Three facts cross
 * the wire: running, ended and the planned end time.
 */

/** Rule 7: the payload contains these fields and nothing else. */
export const PAIRING_PAYLOAD_FIELDS = ['running', 'ended', 'plannedEndMs'] as const

/**
 * Why the list above is closed, written where the list is: **a fourth field is a new decision, not a
 * new line.** A transport that already carries this frame makes adding to it look free, and it is
 * not - every field here crosses to another person. A session moving between one person's own two
 * devices needs `subject`, `elapsedSeconds` and a break rhythm, and that is a different fact going
 * to a different audience: it gets its own endpoint and its own frame, never this one (F20's
 * transport, F22's move).
 */

/** Rule 1 and rule 2: everything that never crosses. */
export const NEVER_SHARED = [
  'sceneId',
  'soundId',
  'volumePct',
  'breakIntervalMin',
  'notes',
  'reflections',
  'subject',
  'paused',
  'breakTaken',
  'muted',
  'lookedAway',
] as const

/** Rule 3: time zone, local time and device stay private too. */
export const NEVER_SHARED_LOCATION = ['timeZone', 'localTime', 'deviceId'] as const

export function payload(input: {
  running: boolean
  ended: boolean
  plannedEndMs: number
}): Record<string, unknown> {
  return { running: input.running, ended: input.ended, plannedEndMs: input.plannedEndMs }
}

/** Rule 4 and rule 5: the other person sees running or ended, and cannot read a record. */
export function visibleToOther(input: { running: boolean; ended: boolean }): 'running' | 'ended' {
  return input.running ? 'running' : 'ended'
}

export function otherCanReadRecord(): false {
  return false
}

/** Rule 6: nothing in a third person's view, and no directory. */
export function thirdPersonSees(): null {
  return null
}

export function directoryOfPairings(): false {
  return false
}
