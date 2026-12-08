/**
 * POST /api/share/plan/invite/accept — the named person accepts their invite (PLN-231 rule 5).
 *
 * The handle is read from the signed-in account, never from the body: a body field would let any
 * caller claim to be the invited person. An invite on a withdrawn share, an expired invite and an
 * invite for another handle are each refused in their own code so the screen can say which it is.
 *
 * Accepting makes the person a member (PRM-101 rule 2, PRM-002 rule 5). The invite names a handle
 * and the share names its owner, and neither names a workspace, so the member row is created in the
 * share owner's own seat: that is the workspace whose courses the invite hands over, and the one
 * place a handle for this share can mean anything. A member who already holds a seat there keeps
 * the handle they chose, and the accept proceeds under that handle.
 *
 * The install owner is unchanged: their reach is install-wide and they hold no member row, so the
 * owner's own handle is still what an owner accepts under.
 *
 * What this does not prove, stated plainly: a plan-share invite carries no address, so the first
 * account to accept a handle-addressed invite takes that handle. The invite's trust is the owner
 * having chosen the handle, which is the same trust it had before; what changes is that the accepter
 * is a member with a handle of their own instead of being judged as the owner.
 */
import { z } from 'zod'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requireOwnerHandle, requirePrincipal } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/index'
import { acceptPlanInvite, planShareInviteContext } from '@learning-hub/db/repos/plan-shares'
import {
  actorAddresses,
  ensureMemberWithHandle,
  ensurePlanShareGuestRole,
  memberWorkspaces,
} from '@learning-hub/db/repos/workspace-admin'
import { HandleTakenError } from '@learning-hub/db/repos/principal-errors'

export const access = { public: false, scope: 'actor', capability: 'sharing.invite' } as const

const bodySchema = z.object({ inviteId: z.string().min(1).max(120) })

type Prepared = { handle: string } | { refusal: 'not-found' | 'not-pending' | 'no-workspace' }

/**
 * The handle the caller accepts under, and the member row that makes the handle theirs.
 *
 * The owner accepts under their own handle and keeps doing so; `acceptInvite` still refuses an owner
 * accepting an invite addressed to someone else, which is the check the wrong-account test pins.
 *
 * Anyone else accepts under the handle of their member row in the share owner's seat, created here
 * when they hold no seat yet. A member who already chose a handle there keeps it, so an invite
 * addressed to a different handle is refused by `acceptInvite` as `wrong-account` rather than being
 * accepted by rewriting the handle the invite named.
 *
 * Two things are settled before the row is written, because a member for an invite that cannot be
 * accepted is a person joined to nothing: the share is live and the invite is still pending and
 * unexpired, and the share owner has a seat to join.
 *
 * What this does not prove, stated plainly: a plan-share invite names a handle and no address, so a
 * person the install knows no address for joins with the invited handle in the address column, and
 * the first account to accept a handle-addressed invite takes that handle. The invite link is the
 * proof of possession, which is the same trust it carried before; what changes is that the accepter
 * is a member with a handle of their own instead of being judged as the install owner.
 */
function prepare(principal: Principal, inviteId: string): Prepared {
  if (principal.isOwner) return { handle: requireOwnerHandle(principal) }
  const context = planShareInviteContext(inviteId)
  if (!context || context.shareRevokedAt !== null) return { refusal: 'not-found' }
  if (context.state !== 'pending' || Date.now() >= context.expiresAt)
    return { refusal: 'not-pending' }
  const seat = memberWorkspaces(context.ownerId)[0]
  if (!seat) return { refusal: 'no-workspace' }
  // The seat grants nothing: the role it carries holds no capability, so the plan the invite names
  // is all this person can reach. A built-in role would hand them the workspace's read surface.
  const { handle } = ensureMemberWithHandle({
    workspaceId: seat.workspaceId,
    actorId: principal.actorId,
    email: actorAddresses(principal.actorId)[0] ?? context.recipientHandle,
    handle: context.recipientHandle,
    role: ensurePlanShareGuestRole(seat.workspaceId, context.ownerId),
  })
  return { handle }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'sharing.invite')
  const { inviteId } = await readJson(req, bodySchema)
  let prepared: Prepared
  try {
    prepared = prepare(principal, inviteId)
  } catch (err) {
    if (err instanceof HandleTakenError)
      return jsonError(409, 'That invite cannot be accepted', undefined, 'handle-taken')
    throw err
  }
  if ('refusal' in prepared) {
    const status = prepared.refusal === 'not-found' ? 404 : 409
    return jsonError(status, 'That invite cannot be accepted', undefined, prepared.refusal)
  }
  const result = acceptPlanInvite({ inviteId, signedInHandle: prepared.handle })
  if (!result.ok) {
    const status =
      result.refusal === 'not-found' ? 404 : result.refusal === 'wrong-account' ? 403 : 409
    return jsonError(status, 'That invite cannot be accepted', undefined, result.refusal)
  }
  return Response.json({ ok: true, state: result.invite.state })
})
