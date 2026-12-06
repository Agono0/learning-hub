/**
 * Which screen a shared link shows, as a value the page can be checked against (spec 20 LMS-147).
 *
 * The route answers three different ways and the page used to fold all of them into one line: anything
 * that was not `invite_required` was shown as "this link was withdrawn", including a link that never
 * existed, a network failure and a server error. A withdrawn link and a mistyped one are the same
 * answer from the server (`not_found`), so the copy may not claim which happened.
 */
export type SharedCourseState =
  'loading' | 'ready' | 'invite' | 'notfound' | 'failed' | 'incomplete'

/** A link with no token cannot open anything, so it is answered without a request. */
export function initialState(token: string | null | undefined): SharedCourseState {
  return token ? 'loading' : 'incomplete'
}

/** The read's error code, mapped to the screen that tells the truth about it. */
export function stateForReadError(error: unknown): SharedCourseState {
  const code = (error as { code?: string } | null | undefined)?.code
  if (code === 'invite_required') return 'invite'
  if (code === 'not_found') return 'notfound'
  return 'failed'
}
