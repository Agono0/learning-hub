/**
 * Motion that carries meaning (spec 08 file 28, AMB-2803). Every meaningful
 * motion is paired with a cue that is not motion, listed in a manifest a
 * reviewer can check.
 */

export type MotionCue = 'pulse' | 'fade' | 'slide-in' | 'none'

export interface CuePairing {
  /** The state change the motion shows. */
  state: string
  motion: MotionCue
  /** A label the user can read. */
  label: string | null
  /** A shape change: border, outline, mark. */
  shape: string | null
  /** A sound the user chose; never the only cue (rule 3). */
  sound: string | null
  /** True when the motion is the only carrier of a value (rule 4). */
  conveysValue: boolean
  /** True when the cue differs only by colour (rule 7). */
  colourOnly: boolean
}

/** Rule 2: the pairing a reviewer checks. */
export const CUE_MANIFEST: CuePairing[] = [
  {
    state: 'session-start',
    motion: 'fade',
    label: 'Session started',
    shape: 'started',
    sound: null,
    conveysValue: false,
    colourOnly: false,
  },
  {
    state: 'session-end',
    motion: 'fade',
    label: 'Session ended',
    shape: 'ended',
    sound: 'end-chime',
    conveysValue: false,
    colourOnly: false,
  },
  {
    state: 'break-start',
    motion: 'pulse',
    label: 'Break started',
    shape: 'break',
    sound: null,
    conveysValue: false,
    colourOnly: false,
  },
  {
    state: 'break-end',
    motion: 'pulse',
    label: 'Break over',
    shape: 'break-over',
    sound: null,
    conveysValue: false,
    colourOnly: false,
  },
  {
    state: 'scene-change',
    motion: 'slide-in',
    label: null,
    shape: 'scene-mark',
    sound: null,
    conveysValue: false,
    colourOnly: false,
  },
  {
    state: 'motion-reduced',
    motion: 'none',
    label: 'Motion reduced',
    shape: 'reduced',
    sound: null,
    conveysValue: false,
    colourOnly: false,
  },
]

/**
 * Rules 1, 3, 4 and 7: a meaningful motion needs a non motion cue, a sound can
 * never be the only cue, motion may not carry a value alone and no cue may be
 * colour alone.
 */
export function cueErrors(pairing: CuePairing): string[] {
  const errors: string[] = []
  const hasNonMotion = pairing.label !== null || pairing.shape !== null
  if (pairing.motion !== 'none' && !hasNonMotion) errors.push('unpaired motion')
  if (pairing.sound !== null && !hasNonMotion) errors.push('sound is the only cue')
  if (pairing.conveysValue) errors.push('value carried by motion')
  if (pairing.colourOnly) errors.push('colour is the only cue')
  return errors
}

/** Every entry in the manifest must pass the rules. */
export function manifestErrors(manifest: CuePairing[] = CUE_MANIFEST): string[] {
  const errors: string[] = []
  for (const pairing of manifest) {
    for (const error of cueErrors(pairing)) errors.push(`${pairing.state}: ${error}`)
  }
  return errors
}

/** Rule 6: a screen reader gets the state change as a status line, not as movement. */
export function statusMessage(state: string): string {
  const pairing = CUE_MANIFEST.find((entry) => entry.state === state)
  if (!pairing) return state
  return pairing.label ?? state
}
