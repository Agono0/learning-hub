/**
 * Repeated no-shows pause new requests from one side (spec SOC-408 rule 5, a proposal: three in 90
 * days, a pause of 14 days). Pure rules: no I/O and no clock. A cancellation is never a no-show.
 * The pause is stated with its reason and its end, and it is a count of sessions, never a score.
 */

/** This many no-shows by one side inside the window pause that side's new requests. */
export const NO_SHOW_LIMIT = 3
/** The window the no-shows are counted in. */
export const NO_SHOW_WINDOW_MS = 90 * 86_400_000
/** How long the pause lasts, counted from the latest no-show. */
export const NO_SHOW_PAUSE_MS = 14 * 86_400_000

export type RequestPause = { paused: false } | { paused: true; until: number; count: number }

/**
 * `noShowAts` are the end times of the sessions this side did not attend. The side is paused while
 * three or more fall in the window and the latest is less than 14 days old.
 */
export function judgeRequestPause(noShowAts: readonly number[], now: number): RequestPause {
  const inWindow = noShowAts
    .filter((at) => at <= now && now - at <= NO_SHOW_WINDOW_MS)
    .sort((a, b) => b - a)
  if (inWindow.length < NO_SHOW_LIMIT) return { paused: false }
  const until = inWindow[0]! + NO_SHOW_PAUSE_MS
  return now < until ? { paused: true, until, count: inWindow.length } : { paused: false }
}
