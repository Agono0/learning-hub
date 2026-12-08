/**
 * Partial-round saving for the audio commute (spec 46.04 MTC-404).
 *
 * The page used to POST only when the last card was graded, so a learner who graded three of twelve
 * and closed the tab lost all three: the route accepts a partial `handsFreeInputs` array, but nothing
 * ever sent one. These are the pure parts, kept out of the page so they can be tested without a DOM:
 * which grades are still owed to the server, and what a partial round sends.
 *
 * The server grades every input through `executeReview`, so an input must be sent exactly once. The
 * page therefore counts what it has already sent and only ever sends the tail; a finished round sends
 * the tail too - the whole list when no flush has carried anything, which is the usual case -
 * and marks it as sent, so a later flush has nothing to do.
 */

export interface PartialRoundBody<T> {
  sessionMode: 'commute'
  cardsReviewed: number
  durationSeconds: number
  binauralMode: string
  handsFreeInputs: T[]
  /** Minted once for this POST; a resend of the same body keeps it, so the server grades it once. */
  requestId: string
}

/** A fresh id for one commute POST (8 to 64 characters, as the route's schema asks). */
export function newRequestId(): string {
  const c = globalThis.crypto as Crypto | undefined
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

/** The graded inputs no POST has carried yet. `sentCount` is how many the last successful POST held. */
export function unsavedInputs<T>(graded: readonly T[], sentCount: number): T[] {
  if (!Number.isFinite(sentCount) || sentCount <= 0) return [...graded]
  if (sentCount >= graded.length) return []
  return graded.slice(Math.trunc(sentCount))
}

/** A partial round is worth a request only when it carries at least one grade. */
export function shouldFlushPartial<T>(graded: readonly T[], sentCount: number): boolean {
  return unsavedInputs(graded, sentCount).length > 0
}

/** The body for an abandoned round: the grades so far, and how long the learner had been at it. */
export function partialRoundBody<T>(
  graded: readonly T[],
  sentCount: number,
  durationSeconds: number,
  binauralMode: string,
): PartialRoundBody<T> | null {
  const pending = unsavedInputs(graded, sentCount)
  if (pending.length === 0) return null
  return {
    sessionMode: 'commute',
    cardsReviewed: pending.length,
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
    binauralMode,
    handsFreeInputs: pending,
    requestId: newRequestId(),
  }
}
