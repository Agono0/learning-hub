/**
 * Audio differences between shells (spec 08 file 38, AMB-3603). What each shell
 * can do, stated per shell, with no promise the platform controls.
 */

import type { Shell } from './shells'

/** Rules 1 and 2: one line per shell, no promise beyond the platform. */
export function backgroundAudioLine(shell: Shell): string {
  if (shell === 'desktop') return 'The installed app can keep playing in the background.'
  if (shell === 'tab') return 'A browser tab keeps playing only if your browser allows it.'
  return 'The phone app keeps playing only if the system allows background audio.'
}

/** Rule 3: a shell that cannot continue pauses instead of playing silence. */
export function whenCannotContinue(): { pauses: true; playsSilence: false } {
  return { pauses: true, playsSilence: false }
}

/** Rules 4 and 5: said once on return with a resume offer, and a permission asked once at most. */
export function onPlatformStop(): { saysOnce: true; offersResume: true } {
  return { saysOnce: true, offersResume: true }
}

export function askPermission(input: { refusedBefore: boolean }): {
  asks: boolean
  oneSentence: true
} {
  return { asks: !input.refusedBefore, oneSentence: true }
}

/** Rules 6 and 7: the same mix everywhere, with no shell specific gain. */
export function shellGainChange(shell: Shell): number {
  void shell
  return 0
}
