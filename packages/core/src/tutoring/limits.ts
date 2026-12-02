/**
 * Limits on asking for tutoring (spec SOC-1107). Pure rules: no I/O and no clock.
 * The limits apply to asking only; accepting help is never limited. Every refusal names the limit
 * and when it resets, so a learner is never turned away with a bare no.
 */

/** At most this many requests in the rolling window, on top of the open-request cap. */
export const ASK_LIMIT = 10
/** The rolling window the requests are counted in. */
export const ASK_WINDOW_MS = 7 * 86_400_000
/** This many declines inside the window suggests the course material before asking again. */
export const DECLINE_SUGGESTION_THRESHOLD = 5

export type AskVerdict =
  { ok: true } | { ok: false; limit: number; resetsAt: number; count: number }

/** `sentAts` are the times this learner sent requests. The oldest in the window decides the reset. */
export function judgeAskLimit(sentAts: readonly number[], now: number): AskVerdict {
  const inWindow = sentAts
    .filter((at) => at <= now && now - at < ASK_WINDOW_MS)
    .sort((a, b) => a - b)
  if (inWindow.length < ASK_LIMIT) return { ok: true }
  const oldestCounted = inWindow[inWindow.length - ASK_LIMIT]!
  return {
    ok: false,
    limit: ASK_LIMIT,
    resetsAt: oldestCounted + ASK_WINDOW_MS,
    count: inWindow.length,
  }
}

/**
 * The one dismissible line a learner sees after five declines in the window. A decline counts here
 * whether or not the learner asked someone else next, so it is a nudge and never a block.
 */
export function suggestsCourseMaterial(declineAts: readonly number[], now: number): boolean {
  return (
    declineAts.filter((at) => at <= now && now - at < ASK_WINDOW_MS).length >=
    DECLINE_SUGGESTION_THRESHOLD
  )
}
