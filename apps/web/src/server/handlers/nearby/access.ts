/**
 * Access seam for the nearby (local sync) API routes (spec 26-local-sync).
 *
 * Every nearby route calls {@link requirePrincipal} before it reads a body or touches state, so
 * there is one declaration of who may reach them. `apps/web/tests/nearby-access.test.ts` fails when
 * a nearby route skips it.
 *
 * This resolves the real principal (lib/auth): the desktop hub worker's in-process mark, a session
 * cookie, or an API key, in that order. Nothing here treats "no credentials" as the local owner.
 * That used to be the rule, which is true on a desktop where only the owner's own webview can call
 * the handlers and false on a hosted server, where it let any anonymous caller read and write the
 * pairing, peers, session and event routes. The desktop keeps working because its worker marks its
 * own requests as in-process; a network caller cannot carry that mark.
 */
import { requirePrincipal as requireSessionPrincipal } from '@/lib/auth'

export interface NearbyPrincipal {
  principalId: string
}

/** Returns the caller's principal or throws 401 (no principal) / 403 (not the owner). */
export function requirePrincipal(req: Request): NearbyPrincipal {
  return { principalId: requireSessionPrincipal(req).actorId }
}
