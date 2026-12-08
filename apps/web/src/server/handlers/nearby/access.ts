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
 * refuse them, and `apps/web/tests/nearby-access.test.ts` drives the routes with a real key, so a
 * dropped argument fails there instead of passing as a call that is present.
 *
 * It returns the principal it resolved so a route that has an additional session-only action can
 * check `via` before doing that action.
 *
 * The guard now performs the check its name states, which is the second half of the same defect.
 * `requirePrincipal` answers who is asking and admits a key on identity alone, so a pass-through
 * called `requireOwnerPrincipal` was a promise the body did not keep: the whole nearby surface
 * answered an owner-minted key, with any scope, as the owner. A key is refused here rather than
 * bounded, because pairing and sync move the install's content to a new device and a key is a
 * credential that can be replayed with no person present, which is the reason `classroom.ts` refuses
 * a key the roster role.
 *
 * The refusal is `requireSessionOnly`'s, not a seventh copy of it. That helper has held the rule
 * since the api-keys work (403 `session_required`), and `apps/web/tests/session-only-one-helper.test.ts`
 * exists because six routes had written the branch out by hand before it. This file imports it
 * instead of repeating it, so a change to the rule has one place to land.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import type { CapabilityId } from '@learning-hub/core/workspace/capabilities'
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '../api-keys/_session'

/**
 * The owner, in a session, or a refusal. The route capability is forwarded, not swallowed.
 *
 * A key answers 403 `session_required` from `requireSessionOnly`. A member session never reaches
 * the second check, because no nearby call site passes `allowMember` and `requirePrincipal` refuses
 * a non-owner session first; it is here so that a call site which starts admitting members has to
 * come back to this file rather than silently widening the surface.
 */
export function requireOwnerPrincipal(
  req: Request,
  opts: { capability?: CapabilityId; workspaceId?: string; allowMember?: boolean } = {},
): Principal {
  // Identity first, then authorization. Passing the capability into the session door answered a key
  // with `capability_missing`, which named the capability this route wants to a caller that is not a
  // session at all. A key is refused as a key before anything about the route's requirements is
  // said; the capability is checked on the principal that survives that door.
  const { capability, ...sessionOpts } = opts
  const principal = requireSessionOnly(req, {
    ...sessionOpts,
    message:
      "The nearby routes move this install's content between devices. Use the owner's signed-in session.",
  })
  if (capability) requirePrincipal(req, { ...sessionOpts, capability })
  if (!principal.isOwner) {
    throw new ApiError(
      403,
      "The nearby routes are the owner's. Use the owner's signed-in session.",
      { code: 'owner_required' },
      'owner_required',
    )
  }
  return principal
}

/**
 * The owner's actor id, or the same refusal.
 *
 * One implementation, not two: the check lives in `requireOwnerPrincipal` and this reads the id off
 * the principal it returns. Pairing and sync start move the install's content to a new device, so
 * they require a session.
 */
export function requireOwnerActorId(req: Request): string {
  return requireOwnerPrincipal(req).actorId
}
