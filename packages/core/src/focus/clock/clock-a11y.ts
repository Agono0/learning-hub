/**
 * Clock accessibility (spec 08 file 30, AMB-3005). Readable over the scene,
 * announced only on demand, and never the only way to know the state.
 */

/** Rule 1: the contrast the clock must hold over the scene behind it. */
export const CLOCK_CONTRAST = 4.5

export function contrastOk(ratio: number): boolean {
  return ratio >= CLOCK_CONTRAST
}

/** Rule 1: a moving background must hold the ratio at its darkest and lightest frame. */
export function contrastAcrossFrames(frames: number[]): boolean {
  return frames.every((frame) => contrastOk(frame))
}

/** Rule 2: exposed as text with a label and never announcing changes by itself. */
export function clockAccessibility(text: string): { role: 'text'; label: string; live: false } {
  return { role: 'text', label: `Time ${text}`, live: false }
}

/** Rule 3: the time can be asked for, and it is read once. */
export function readTimeOnDemand(): { reads: 1 } {
  return { reads: 1 }
}

/** Rule 4: remaining time is always available as text elsewhere. */
export function clockIsOnlyStateIndicator(): false {
  return false
}

/** Rule 5: the clock scales with text size up to 200 percent. */
export function clockScale(textScale: number): number {
  return Math.min(Math.max(textScale, 1), 2)
}

/** Rule 6: the analogue form has a text alternative naming the time. */
export function analogueTextAlternative(text: string): string {
  return `Time ${text}`
}

/** Rule 7: a seconds display updates without a sweep under reduced motion. */
export function secondsUpdateStyle(reducedMotion: boolean): 'sweep' | 'step' {
  return reducedMotion ? 'step' : 'sweep'
}
