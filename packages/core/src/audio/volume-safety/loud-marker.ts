/**
 * Telling the user what is loud (spec 08 file 24, AMB-2403). A marker where the
 * comfortable range ends, a description rather than advice, and no prompt ever.
 */

/** Rule 1: the marker sits where the master gain reaches this. */
export const LOUD_MARKER_GAIN = 0.5

/** Rules 1, 5 and 6: shown on the track when it means something, never snapping or blocking. */
export function marker(input: { systemVolumeLow: boolean }): {
  visible: boolean
  at: number
  label: string
  snaps: false
  blocks: false
} {
  return {
    visible: !input.systemVolumeLow,
    at: LOUD_MARKER_GAIN,
    label: 'loud',
    snaps: false,
    blocks: false,
  }
}

/** Rule 2: above the marker the track changes tone and the control still works. */
export function aboveMarker(gain: number): { toneChanges: boolean; controlWorks: true } {
  return { toneChanges: gain > LOUD_MARKER_GAIN, controlWorks: true }
}

/** Rules 3 and 7: the screen reader hears a value description, never a warning or advice. */
export function accessibleDescription(gain: number): string {
  return gain > LOUD_MARKER_GAIN
    ? `Volume ${Math.round(gain * 100)} percent, above the loud mark`
    : `Volume ${Math.round(gain * 100)} percent`
}

/** Rule 4: no prompt, modal or reminder about volume, ever. */
export function prompts(): false {
  return false
}
