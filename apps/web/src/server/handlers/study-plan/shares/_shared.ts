/**
 * Helpers shared by the plan-share handlers (19.14) — not a route (no HTTP method exports).
 *
 * A refusal from the core rules is a decision, not a server fault: each one maps to a status the
 * screen can act on, and the rule's own code travels with it so the copy can name the reason.
 */
import type { PlanShare } from '@learning-hub/core/share/plan-share'
import type { InviteState, PlanInvite } from '@learning-hub/core/share/plan-invite'
import { errorJson } from '@/server/handlers/errors'

/**
 * What the sharing screen may see of a share. The token hash, the token and the owner id never leave
 * this module: the screen works with ids, and the owner is the person asking.
 */
export function shareView(share: PlanShare) {
  return {
    id: share.id,
    planId: share.planId,
    visibility: share.visibility,
    groupId: share.groupId,
    scope: share.scope,
    createdAt: share.createdAt,
    revokedAt: share.revokedAt,
    revokedReason: share.revokedReason,
    scopeChanges: share.scopeChanges,
  }
}

/** What the sharing screen may see of an invite: the handle as typed, and the state a reader acts on. */
export function inviteView(invite: PlanInvite, state: InviteState) {
  return {
    id: invite.id,
    shareId: invite.shareId,
    recipientHandle: invite.recipientHandle,
    state,
    createdAt: invite.createdAt,
    expiresAt: invite.expiresAt,
    acceptedAt: invite.acceptedAt,
    modeOverride: invite.modeOverride,
  }
}

/** The status each core refusal answers with. Anything unlisted is a bad request, never a 500. */
const REFUSAL_STATUS: Record<string, number> = {
  'not-owner': 403,
  'not-group-member': 403,
  'wrong-account': 403,
  'not-signed-in': 401,
  'bad-token': 400,
  'empty-handle': 400,
  'name-not-confirmed': 400,
  'duplicate-id': 409,
  'token-reserved': 409,
  'share-not-invite': 409,
  'share-withdrawn': 409,
  'not-pending': 409,
  'not-found': 404,
}

/** Turn a core refusal into the response the screen gets, with the rule's code. */
export function refusalResponse(refusal: string): Response {
  return errorJson({ error: refusal, code: refusal }, REFUSAL_STATUS[refusal] ?? 400)
}
