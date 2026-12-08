/**
 * Typed refusals for workspace invites (PRM-029 rule 5, PRM-025 rule 3).
 *
 * They live here rather than in `invites.ts` for the same reason `principal-errors.ts` exists: the
 * edge maps these refusals to a status, and importing `invites.ts` to name the class pulled the db
 * client, the whole schema and the review service into every route that only needed the type. This
 * module imports nothing.
 */

/** A refused create or accept because the seats are full (PRM-029 rule 5). */
export class NoSeatError extends Error {
  readonly code = 'no_seat'
  constructor() {
    super('no_seat: this workspace has no free seat; ask an owner to raise the limit')
    this.name = 'NoSeatError'
  }
}

/** A refused create over the rate limit (PRM-025 rule 3): retryAfterSeconds, no detail. */
export class RateLimitedError extends Error {
  readonly retryAfterSeconds: number
  constructor(retryAfterSeconds: number) {
    super('too many invites; try again later')
    this.name = 'RateLimitedError'
    this.retryAfterSeconds = retryAfterSeconds
  }
}
