/**
 * @file refresh.ts
 * @description The display profile a screen draws with (spec 16.42 DSP-005).
 *
 * A high refresh screen can carry ink at its own rate, and an e-ink device cannot: every animation on
 * it is a flash of the whole page, and a page turn that fades is a page turn that smears. The same code
 * cannot serve both by accident, so the profile is derived from the display and can be forced.
 *
 * This module is the profile and the rules behind it. It does not draw: it says the frame rate to aim
 * for, whether motion is allowed, whether contrast goes up, and whether page turns are instant.
 */

/** What the reader asked for (rule 3). */
export type DisplayMode = 'auto' | 'smooth' | 'eink'

/** The modes the setting offers, in the order it shows them. */
export const DISPLAY_MODES: readonly DisplayMode[] = ['auto', 'smooth', 'eink']

/** What a display reports about itself, where the platform says. */
export interface DetectedDisplay {
  /** The screen's refresh rate, or null when the platform does not say. */
  refreshHz: number | null
  /** True on an e-ink panel, which the platform reports through its own hint. */
  eink: boolean
}

/** What a screen draws with. */
export interface DisplayProfile {
  /** The rate to aim for, which is the display's own rate when it is known (rule 1). */
  maxFps: number
  /** False in e-ink mode: no animation at all (rule 2). */
  animations: boolean
  /** True in e-ink mode, where contrast matters more than colour (rule 2). */
  highContrast: boolean
  /** True in e-ink mode: a page turn is a page, not a transition (rule 4). */
  instantPageTurns: boolean
}

/** The rate assumed when the platform will not say, which is the common 60 Hz floor. */
export const DEFAULT_FPS = 60

/** The rate e-ink mode targets, which is a page at a time rather than a frame rate. */
export const EINK_FPS = 1

/** True when the mode was chosen rather than derived, which the setting shows (rule 3). */
export function forcesMode(mode: DisplayMode): boolean {
  return mode !== 'auto'
}

/**
 * The profile for a mode and a display (rules 1 to 4). `auto` follows the display: e-ink panels get the
 * e-ink profile and everything else draws at its own rate. A forced mode wins over the detection, which
 * is the point of forcing it.
 */
export function displayProfile(mode: DisplayMode, detected: DetectedDisplay): DisplayProfile {
  const eink = mode === 'eink' || (mode === 'auto' && detected.eink)
  if (eink) {
    return { maxFps: EINK_FPS, animations: false, highContrast: true, instantPageTurns: true }
  }
  const hz =
    detected.refreshHz !== null && detected.refreshHz > 0 ? detected.refreshHz : DEFAULT_FPS
  return { maxFps: hz, animations: true, highContrast: false, instantPageTurns: false }
}
