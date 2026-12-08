/**
 * Typed refusals for reviews (→ 404 and → 400 at the edge).
 *
 * They live here rather than in `review-service.ts` for the same reason `principal-errors.ts` exists:
 * `apps/web/src/lib/api.ts` maps these refusals to a status, and importing `review-service.ts` to name
 * the class pulled the scheduler, the db client and the whole schema into every route. This module
 * imports nothing.
 */

/** Thrown when a review references a cardId that does not exist (→ 404). */
export class CardNotFoundError extends Error {
  constructor(cardId: number) {
    super(`Card not found: ${cardId}`)
    this.name = 'CardNotFoundError'
  }
}

/** Thrown when a review payload fails validation (→ 400). */
export class ValidationError extends Error {
  /**
   * An optional machine code for the refusals a screen has to tell apart. It is additive: a caller
   * that ignores it still gets the same 400 and the same message, so nothing that matched on the
   * message changes behaviour (#2901 follow-up).
   */
  readonly code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'ValidationError'
    this.code = code
  }
}
