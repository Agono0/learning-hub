/**
 * Undoing a risky change before it becomes permanent (BIN-003).
 *
 * A setting that can hide or delete something applies, then counts down in words and reverts itself
 * if nobody confirms. The countdown is text, not a shrinking bar, the confirm is reachable from the
 * keyboard, and the window can be extended once the reader is in the middle of something.
 *
 * What it does not do: it does not run a clock. Every function takes the current time, so a test can
 * step through the window without waiting.
 */

/** The window a risky change stays reversible for. */
export const REVERT_WINDOW_MS = 15000

/** How much one extension adds. */
export const REVERT_EXTEND_MS = 5000

/** A risky change waiting to be confirmed. */
export interface RevertWindow {
  /** When the change reverts if nobody confirms. */
  deadline: number
  confirmed: boolean
  /** How many times the window has been extended, so the interface can stop offering it. */
  extensions: number
}

/** Open a revert window at `now` (rule 3: the change applies, and reverts by default). */
export function openRevertWindow(now: number, windowMs: number = REVERT_WINDOW_MS): RevertWindow {
  return { deadline: now + Math.max(0, windowMs), confirmed: false, extensions: 0 }
}

/** Confirm the change, which makes it permanent (rule 2). */
export function confirmRevert(window: RevertWindow): RevertWindow {
  return { ...window, confirmed: true }
}

/** Extend the window, up to two times (rule 4). */
export function extendRevert(
  window: RevertWindow,
  now: number,
  extraMs: number = REVERT_EXTEND_MS,
): RevertWindow {
  if (window.confirmed || window.extensions >= 2) return window
  const from = Math.max(now, window.deadline)
  return {
    deadline: from + Math.max(0, extraMs),
    confirmed: false,
    extensions: window.extensions + 1,
  }
}

/** True when the change must be taken back (rule 1 and 3). */
export function shouldRevert(window: RevertWindow, now: number): boolean {
  return !window.confirmed && now >= window.deadline
}

/** Whole seconds left, never negative. */
export function secondsLeft(window: RevertWindow, now: number): number {
  return Math.max(0, Math.ceil((window.deadline - now) / 1000))
}

/** The countdown in words (rule 1). */
export function countdownText(
  window: RevertWindow,
  now: number,
): { key: string; params: { seconds: number } } {
  return { key: 'a16.state.revertCountdown', params: { seconds: secondsLeft(window, now) } }
}
