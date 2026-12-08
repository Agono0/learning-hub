/**
 * A repository failure the route can attribute, or a 500 the dispatcher logs (#6599).
 *
 * The repos in `packages/db` throw bare `Error`s: they are host-agnostic and have no status to give.
 * The route layer used to answer every one of them with a 4xx and the error's own message, so a
 * closed database, a constraint violation or a bug inside a repo reached the caller as
 * `404 league not found` - the person read a refusal of their own request, the access log showed no
 * incident, and the fault lived only in stderr.
 *
 * So a route may only map a cause it can actually establish from the repo's own refusal: a row that
 * is genuinely absent, a conflict the route itself created, a value the repo rejected. Anything else
 * is rethrown untouched, which sends it to `sendError`'s 500 path - the sanitized message plus the
 * `console.error` there - because a route that does not know why a call failed must not claim to.
 *
 * The `match` strings are the interim until the repos carry error types; the follow-up issue names
 * the call sites that will switch to a code instead of a sentence.
 */
import { repoErrorStatus, RepoError } from '@learning-hub/db'
import { ApiError } from '../http'

/** One cause a route can establish, and the status it answers with. */
export interface KnownCause {
  /** Substring of the repo's message that states the cause. */
  match: string
  status: number
  /** The machine code the refusal carries, e.g. `league_not_found`. */
  code: string
}

/**
 * Answer a known cause with its 4xx, or rethrow so the dispatcher answers 500 and logs the cause.
 *
 * Call this from the `catch` of a repo call. It never returns: either it throws an `ApiError` the
 * caller asked for, or it throws the original error unchanged.
 */
export function repoFailure(err: unknown, known: readonly KnownCause[]): never {
  // A repo that names its cause is answered from the code (#6601). The substring list below is the
  // interim for the repos not converted yet, and each family deletes its entries as it converts, so
  // this fallback shrinks rather than living on beside the codes.
  if (err instanceof RepoError) {
    const status = repoErrorStatus(err.code)
    if (status !== null) throw new ApiError(status, err.message, undefined, err.code)
    // A code no table names is a bug in the repo, not the caller's mistake: fall through to the 500.
    throw err
  }
  const message = err instanceof Error ? err.message : String(err)
  const cause = known.find((entry) => message.includes(entry.match))
  if (cause) throw new ApiError(cause.status, message, undefined, cause.code)
  throw err
}
