/**
 * POST /api/share/plan/invite/accept — the named person accepts their invite (PLN-231 rule 5).
 *
 * The handle is read from the signed-in account, never from the body: a body field would let any
 * caller claim to be the invited person. Only the owner's account has a handle here, and
 * `requireOwnerHandle` keeps it that way if this route ever grows `allowMember` (#3478). An invite
 * on a withdrawn share, an expired invite and an invite for another handle are each refused in
 * their own code so the screen can say which it is.
 */
import { z } from 'zod'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requireOwnerHandle, requirePrincipal } from '@/lib/auth'
import { acceptPlanInvite } from '@learning-hub/db/repos/plan-shares'

const bodySchema = z.object({ inviteId: z.string().min(1).max(120) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'sharing.invite')
  const { inviteId } = await readJson(req, bodySchema)
  const result = acceptPlanInvite({ inviteId, signedInHandle: requireOwnerHandle(principal) })
  if (!result.ok) {
    const status =
      result.refusal === 'not-found' ? 404 : result.refusal === 'wrong-account' ? 403 : 409
    return jsonError(status, 'That invite cannot be accepted', undefined, result.refusal)
  }
  return Response.json({ ok: true, state: result.invite.state })
})
