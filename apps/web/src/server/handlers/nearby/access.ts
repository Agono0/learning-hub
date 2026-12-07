/**
 * Access seam for the nearby (local sync) API routes (spec 26-local-sync).
 *
 * Every nearby route goes through this file before it reads a body or touches state, so there is one
 * declaration of which capability the route names. A key may reach a route only when its scope and
 * the holder's seat both carry that capability.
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
 * It returns the principal it resolved so a route that has an additional session-only action can
 * check `via` before doing that action.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import type { CapabilityId } from '@learning-hub/core/workspace/capabilities'
import { requirePrincipal as requireSessionPrincipal } from '@/lib/auth'

/**
 * Returns the authenticated principal and forwards the exact route capability.
 */
export function requireOwnerPrincipal(
  req: Request,
  opts: { capability?: CapabilityId; workspaceId?: string; allowMember?: boolean } = {},
): Principal {
  return requireSessionPrincipal(req, opts)
}

/** Pairing and sync start move the install's content to a new device, so they require a session. */
export function requireOwnerActorId(req: Request): string {
  const principal = requireSessionPrincipal(req)
  if (!principal.isOwner || principal.via === 'api_key') {
    throw new Error('owner_session_required')
  }
  return principal.actorId
}
