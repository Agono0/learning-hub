/**
 * Typed refusals for principal writes (spec 11 PRM-101, PRM-106).
 *
 * Each one carries a stable `code` so the edge answers with the right status
 * and the client can act on the reason rather than parse a sentence: a taken
 * handle or a merge the rules refuse is 409, a cap that is reached is 409 with
 * the cap's name (PRM-106 rule 3).
 */

/** A handle someone else already holds (PRM-101 rule 2). 409 at the edge. */
export class HandleTakenError extends Error {
  readonly code = 'handle_taken'
  constructor(readonly handle: string) {
    super(`The handle "${handle}" is already taken in this workspace`)
    this.name = 'HandleTakenError'
  }
}

/** A second principal for the same address (PRM-101 rule 1). 409 at the edge. */
export class EmailTakenError extends Error {
  readonly code = 'email_taken'
  constructor(readonly email: string) {
    super('Another member already uses this address in this workspace')
    this.name = 'EmailTakenError'
  }
}

/** A merge the core decision refused (PRM-101 rules 4 and 5). 409 at the edge. */
export class MergeRefusedError extends Error {
  readonly code: string
  constructor(
    readonly reason: 'not_admin' | 'same_principal' | 'grant_conflict' | 'stale_grant_list',
    readonly conflictingPages: readonly string[] = [],
  ) {
    super(
      reason === 'grant_conflict'
        ? 'Both accounts hold a grant on the same page; decide those pages first'
        : reason === 'stale_grant_list'
          ? 'The grants changed since this dialog opened; reopen it'
          : reason === 'same_principal'
            ? 'Those are the same account'
            : 'Only an admin or the owner can merge accounts',
    )
    this.code = reason
    this.name = 'MergeRefusedError'
  }
}

/** A seat cap that is already full (PRM-106 rule 3). 409 with the cap's name. */
export class LimitReachedError extends Error {
  readonly code = 'limit_reached'
  constructor(
    readonly limit: 'members' | 'guests',
    readonly count: number,
    readonly cap: number,
  ) {
    super(`The ${limit} limit is reached (${count} of ${cap})`)
    this.name = 'LimitReachedError'
  }
}
