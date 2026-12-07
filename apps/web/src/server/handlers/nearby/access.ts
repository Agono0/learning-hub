/**
 * Access seam for the nearby (local sync) API routes (spec 26-local-sync).
 *
 * Every nearby route goes through this file before it reads a body or touches state, so there is one
 * declaration of who may reach them: the caller is the owner, and holds the capability the route
 * names.
 *
 * This resolves the real principal (lib/auth): the desktop hub worker's in-process mark, a session
 * cookie, or an API key, in that order. Nothing here treats "no credentials" as the local owner.
 * That used to be the rule, which is true on a desktop where only the owner's own webview can call
 * the handlers and false on a hosted server, where it let any anonymous caller read and write the
 * pairing, peers, session and event routes. The desktop keeps working because its worker marks its
 * own requests as in-process; a network caller cannot carry that mark.
 *
 * The options are forwarded, not swallowed. This wrapper used to take one parameter and build its
 * own result, so every `{ capability }` a nearby call site passed was dropped on the floor and no
 * nearby route had a capability gate at all: an owner-minted key holding `page:read` could pair a
 * device, rename a trusted peer and revoke one. A guard that accepts options has to honour them or
 * refuse them, and `apps/web/tests/nearby-access.test.ts` now drives the routes with a real key, so a
 * dropped argument fails there instead of passing as a call that is present.
 *
 * The name says both halves of what it does: it refuses a caller that is not the owner, and it
 * returns the principal it resolved. Returning the principal rather than one field of it is the
 * point - a route that needs to know how the caller got in reads `via` from this value, and there is
 * no second door for it to open. A seam that gives up the principal for one field is how the
 * original bug happened.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { requirePrincipal as requireSessionPrincipal } from '@/lib/auth'

/**
 * Returns the caller's principal, or throws 401 (no principal) / 403 (not the owner, or the caller's
 * key does not hold the capability the route named).
 */
export function requireOwnerPrincipal(
  req: Request,
  opts: { capability?: string; workspaceId?: string; allowMember?: boolean } = {},
): Principal {
  return requireSessionPrincipal(req, opts)
}
