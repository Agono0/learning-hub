import { en as en_l5_owner_auth } from '@learning-hub/core/i18n/catalogs/lanes/l5-owner-auth'
/**
 * The sentence a refused pairing shows, chosen from the failure rather than from its words.
 *
 * `POST /api/auth/pair` answers one message for every wrong-secret case on purpose (the reason would
 * help a guesser) and puts the real one in `code`, so the screen cannot branch on the text. What it
 * can branch on is the status: 429 is the global lockout, 409 is an install that already has an
 * owner, and 0 is a request that never left the browser.
 *
 * The lockout is the case worth the extra branch: the route sends `Retry-After` on a 429 and the
 * transport parses it into `retryAfterMs`, so the one part of that refusal a person can act on - how
 * long to wait - is already in hand. Dropping it leaves "try again later" as the answer to a question
 * the server has already answered in seconds.
 *
 * Read structurally rather than with `instanceof`: the transport has more than one module instance in
 * this app (the worker path, the render stub), and a failure that crossed one of those boundaries is
 * still a failure with a status.
 */
export type PairTranslator = (key: string, params?: Record<string, string | number>) => string

function failureStatus(error: unknown): number {
  const status = (error as { status?: unknown } | null)?.status
  return typeof status === 'number' && Number.isFinite(status) ? status : 0
}

function failureRetryAfterMs(error: unknown): number | undefined {
  const ms = (error as { retryAfterMs?: unknown } | null)?.retryAfterMs
  return typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? ms : undefined
}

export function pairFailureMessage(error: unknown, t: PairTranslator): string {
  const status = failureStatus(error)
  if (status === 429) {
    const retryAfterMs = failureRetryAfterMs(error)
    if (retryAfterMs === undefined) return t(en_l5_owner_auth['l5auth.error.locked'])
    return t(en_l5_owner_auth['l5auth.error.lockedWithWait'], {
      seconds: Math.ceil(retryAfterMs / 1000),
    })
  }
  if (status === 409) return t(en_l5_owner_auth['l5auth.error.owner'])
  if (status === 0) return t(en_l5_owner_auth['l5auth.error.network'])
  return t(en_l5_owner_auth['l5auth.error.bad'])
}
