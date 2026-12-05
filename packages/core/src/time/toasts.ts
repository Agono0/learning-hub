/**
 * @file toasts.ts
 * @description How long a toast stays, and when it waits (spec 16.59 TMP-003).
 *
 * A toast that leaves too early is a message the reader never got: it vanishes while they are reading
 * it, or while their keyboard focus is on its own dismiss button. A toast that leaves too late covers
 * the thing they moved on to. And an error that disappears on a timer is worse than no error, because
 * the reader looks up and the explanation is gone.
 *
 * This module owns the timing decisions, pure and clock-injected, so a test runs a whole toast with no
 * timers: the read time scales with how much there is to read, an error persists until dismissed, a
 * reader who can take longer can have longer, focus and hover hold the toast and release it, and the
 * dismiss key is one key rather than a pointer journey.
 *
 * What it does not do: it does not render, animate or announce anything, and it holds no React state.
 * The component that shows the toast owns the timer and asks this module what to do with it.
 */

/** Where a toast's time starts before any text is counted. */
export const TOAST_BASE_MS = 3_000

/** No toast that can leave on its own leaves sooner than this, however short its text. */
export const TOAST_MIN_MS = 4_000

/** No toast stays longer than this on its own: past it, a message is clutter, not information. */
export const TOAST_MAX_MS = 15_000

/** Reading speed used to size the time, in characters per second, which is a slow comfortable pace. */
export const READING_CHARS_PER_SECOND = 17

/** How much longer a reader who asked for longer times gets. */
export const LONGER_FACTOR = 1.5

export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger'

/** What the toast says, which is what decides how long it needs. */
export interface ToastText {
  title: string
  description?: string
}

export interface ToastTimingOptions {
  /** An error is read, not glanced at, so a `danger` toast persists until it is dismissed (rule 4). */
  tone?: ToastTone
  /** True when the reader asked for longer times (rule 5). */
  longer?: boolean
}

export interface ToastTiming {
  /** How long it stays before leaving on its own; zero means it waits for the reader. */
  durationMs: number
  /** True when it never leaves on its own. */
  persistent: boolean
}

/** The time it takes to read a toast at a comfortable pace (rule 1). */
export function readTimeMs(text: ToastText): number {
  const characters = `${text.title} ${text.description ?? ''}`.trim().length
  return TOAST_BASE_MS + Math.ceil((characters / READING_CHARS_PER_SECOND) * 1_000)
}

/**
 * How long a toast stays (rules 1, 4 and 5): the read time, clamped so nothing flashes past and
 * nothing camps on the screen, multiplied for a reader who asked for longer, and never a timer at all
 * for an error.
 */
export function toastTiming(text: ToastText, options: ToastTimingOptions = {}): ToastTiming {
  if (options.tone === 'danger') return { durationMs: 0, persistent: true }
  const read = Math.min(TOAST_MAX_MS, Math.max(TOAST_MIN_MS, readTimeMs(text)))
  const durationMs = options.longer ? Math.round(read * LONGER_FACTOR) : read
  return { durationMs, persistent: false }
}

/** True for the key that dismisses a toast without reaching for the pointer (rule 3). */
export function isDismissKey(key: string): boolean {
  return key === 'Escape'
}

/** A running toast's clock. */
export interface ToastClock {
  remainingMs: number
  /** How many things are holding it: focus, hover, or both. It only runs when nothing holds it. */
  holds: number
  /** True for an error, which never expires on its own (rule 4). */
  persistent: boolean
}

/** Starts a toast's clock from its timing. */
export function startToast(timing: ToastTiming): ToastClock {
  return { remainingMs: timing.durationMs, holds: 0, persistent: timing.persistent }
}

/**
 * Holds a toast because focus or hover is on it (rule 2).
 *
 * Holds are counted rather than set: a reader can be hovering the toast while their keyboard focus is
 * on its dismiss button, and the end of the hover must not start the clock again while focus is still
 * there.
 */
export function pauseToast(clock: ToastClock): ToastClock {
  return { ...clock, holds: clock.holds + 1 }
}

/** Releases one hold, and lets the toast run again only when nothing is holding it (rule 2). */
export function resumeToast(clock: ToastClock): ToastClock {
  return { ...clock, holds: Math.max(0, clock.holds - 1) }
}

/** True when the toast is waiting for the reader rather than counting down. */
export function isHeld(clock: ToastClock): boolean {
  return clock.persistent || clock.holds > 0
}

/**
 * Moves a toast's clock forward, and says whether it should leave (rules 2 and 4). A held or persistent
 * toast does not age at all, so no time is lost while the reader is on it.
 */
export function elapseToast(
  clock: ToastClock,
  elapsedMs: number,
): { clock: ToastClock; expired: boolean } {
  if (isHeld(clock)) return { clock, expired: false }
  const remainingMs = clock.remainingMs - Math.max(0, elapsedMs)
  if (remainingMs > 0) return { clock: { ...clock, remainingMs }, expired: false }
  return { clock: { ...clock, remainingMs: 0 }, expired: true }
}
