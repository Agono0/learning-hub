/**
 * A repository failure that names its cause, instead of one a route has to read off the sentence.
 *
 * The repos in `packages/db` are host-agnostic and have no status to give, which is right: a status is
 * the route's decision. What they can carry is a code. A route that has to answer "was that row
 * absent, or did the database close underneath me?" cannot answer it from prose - and the interim that
 * tried, `KnownCause` in `apps/server/src/routes/repo-error.ts`, matches substrings like `'not found'`
 * and `'needs'`, which is a claim about English rather than about the repo's state (#6601).
 *
 * So a repo that knows its cause throws one of these, with a stable code, and the route maps the code.
 * A repo that does not know keeps throwing a plain `Error`, and the route layer still answers 500 and
 * logs it - which is the property #6599 established and this must not weaken.
 *
 * The code is an identifier, never a status: `league_not_found`, not `404`. `REPO_ERROR_STATUS` is the
 * one table that decides what a code answers with, so two routes cannot give the same cause two
 * statuses.
 */
export class RepoError extends Error {
  /** Stable machine code for the cause, e.g. `league_not_found`. Never a status. */
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'RepoError'
    this.code = code
  }
}

/** Throw a {@link RepoError}. Kept beside the class so a call site reads as one line. */
export function repoError(code: string, message: string): never {
  throw new RepoError(code, message)
}

/** The one place a repo code becomes an HTTP status. */
export const REPO_ERROR_STATUS: Readonly<Record<string, number>> = {
  // A row the caller named is genuinely absent.
  league_not_found: 404,
  duel_not_found: 404,
  tournament_not_found: 404,
  player_not_found: 404,
  session_not_found: 404,
  commitment_not_found: 404,
  // The request conflicts with the state the repo found.
  league_conflict: 409,
  duel_not_complete: 409,
  duel_complete: 409,
  duel_conflict: 409,
  tournament_complete: 409,
  tournament_conflict: 409,
  session_in_progress: 409,
  // A user action the session's own state refuses: nothing open, an exit already pending, a cooldown
  // still running. These answered 500 until #7908 - the mirror of #6599, the caller's mistake read as
  // an incident.
  session_not_active: 409,
  session_exit_pending: 409,
  session_exit_cooldown: 409,
  // The request's own values were refused.
  invalid_duel: 400,
  invalid_deck: 400,
  invalid_tournament: 400,
  session_invalid_state: 400,
}

/** The status a code answers with, or null when the code is not one a route may map. */
export function repoErrorStatus(code: string): number | null {
  return REPO_ERROR_STATUS[code] ?? null
}
