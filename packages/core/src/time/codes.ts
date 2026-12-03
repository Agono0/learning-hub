/**
 * @file codes.ts
 * @description A one time code that shows its clock and can be resent (spec 16.59 TMP-005).
 *
 * A code screen with no countdown leaves the reader guessing whether the code is still good, and a
 * resend button that is always live invites them to invalidate the code they just received. The other
 * half of the problem is the screen reader: a countdown that updates every second is a countdown
 * nobody can hear anything over.
 *
 * This module is the timing and the input handling, pure and clock-injected: the countdown in coarse
 * text, the resend gate, a paste that survives the spaces and dashes people copy, and the longer window
 * a reader can ask for.
 */

/** Resend opens thirty seconds after a code is sent (rule 2). */
export const CODE_RESEND_AFTER_MS = 30_000

/** How long a code stays good by default. */
export const CODE_WINDOW_MS = 10 * 60_000

/** The longer window a reader can ask for (rule 5). */
export const LONGER_CODE_WINDOW_MS = 30 * 60_000

/** A screen reader hears the countdown at most this often, which is what keeps it sparse (rule 4). */
export const CODE_ANNOUNCE_EVERY_MS = 30_000

/** True when resend is allowed yet (rule 2). */
export function canResend(sentAtMs: number, nowMs: number): boolean {
  return nowMs - sentAtMs >= CODE_RESEND_AFTER_MS
}

/** The code window for a reader who asked for longer, or the default (rule 5). */
export function codeWindow(longer = false): number {
  return longer ? LONGER_CODE_WINDOW_MS : CODE_WINDOW_MS
}

/** How much of the window is left, never below zero. */
export function codeRemaining(sentAtMs: number, nowMs: number, windowMs = CODE_WINDOW_MS): number {
  return Math.max(0, windowMs - (nowMs - sentAtMs))
}

/**
 * The countdown as text (rule 1), in whole minutes and then in seconds under a minute, so it reads as
 * a clock rather than as a number that changes every tick.
 */
export function codeCountdown(remainingMs: number): string {
  const seconds = Math.ceil(Math.max(0, remainingMs) / 1_000)
  if (seconds <= 0) return 'Expired'
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`
}

/**
 * True when the countdown should be announced now (rule 4): at most every thirty seconds, and always on
 * the last ten, which is the part a reader has to act on.
 */
export function shouldAnnounceCountdown(
  lastAnnouncedMs: number | null,
  remainingMs: number,
  nowMs: number,
): boolean {
  if (remainingMs <= 10_000) return true
  if (lastAnnouncedMs === null) return true
  return nowMs - lastAnnouncedMs >= CODE_ANNOUNCE_EVERY_MS
}

/**
 * Cleans a pasted code (rule 3): people copy codes with spaces and dashes, and sometimes with the
 * surrounding text of the message they arrived in.
 */
export function cleanPastedCode(input: string): string {
  return input.replace(/\D/g, '')
}

/** True when a cleaned code has the length the field expects, which is the only client side check. */
export function isCompleteCode(input: string, length = 6): boolean {
  return cleanPastedCode(input).length === length
}
