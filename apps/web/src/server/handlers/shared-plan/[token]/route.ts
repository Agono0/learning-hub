/**
 * /api/shared/plan/:token — what a viewer of a shared plan receives (19.14, PLN-230 to PLN-235).
 *
 * The token in the path is the only credential a link share has, so it is hashed here and looked up
 * by hash; the token itself is never stored and never logged. Every refusal is the same 404: a dead
 * token, a withdrawn share, a stranger on an invite-only share and a removed group member are
 * indistinguishable to the asker (PLN-230 rule 7, PLN-234 rule 2).
 *
 * The payload is built by naming each field that may go out, so a field the owner left out cannot
 * leak however the snapshot changes. A viewer who tries to edit gets a read-only state, not a
 * permission error (PLN-230 rule 6).
 */
import { hashShareToken } from '@learning-hub/core/share/plan-share'
import {
  buildSharedPayload,
  resolveShareRequest,
  viewerEditOutcome,
} from '@learning-hub/core/share/plan-view'
import { findPlanShareByTokenHash, getSavedStudyPlan, listPlanInvites } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { resolvePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { planSnapshot, todayFrom } from '@/server/handlers/shared-plan/_shared'

type TokenContext = { params: Promise<{ token: string }> }

const notFound = () => errorJson({ error: 'not-found', code: 'not-found' }, 404)

/** GET /api/shared/plan/:token */
export const GET = withRoute(async (req: Request, ctx: TokenContext) => {
  const { token } = await ctx.params
  const now = Date.now()
  const principal = resolvePrincipal(req)
  const signedInHandle = principal.ok ? principal.principal.actorId : null

  const share = findPlanShareByTokenHash(hashShareToken(token))
  if (!share) return notFound()
  const invites = listPlanInvites([share.id])
  const lookup = resolveShareRequest([share], invites, {
    token,
    now,
    signedInHandle,
    // No group shares exist yet: a share is made to anyone with the link or to named people, and the
    // group case arrives with the lane that owns group membership.
    isGroupMember: () => false,
  })
  if (!lookup.found) return notFound()
  const saved = getSavedStudyPlan()
  if (!saved) return notFound()

  return Response.json({
    payload: buildSharedPayload(lookup.share, planSnapshot(saved), todayFrom(req), lookup.mode),
    readOnly: viewerEditOutcome(),
  })
})
