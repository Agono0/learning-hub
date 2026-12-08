/**
 * POST /api/pages/[id]/guests/[guestId]/resend?workspaceId= — send the invite again; the 7 day
 * expiry restarts from this send (PGS-325).
 */
import { resendPageGuestInvite } from '@learning-hub/db/repos/page-guests'
import { GUEST_INVITE_TTL_MS } from '@learning-hub/core/pages/guests'
import { withRoute } from '@/lib/api'
import { notFound, pageAction, pageScope } from '../../../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'sharing.invite',
} as const

type Context = { params: Promise<{ id: string; guestId: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const { guestId } = await ctx.params
  // LH-AUTH: the workspace the guard proved is passed on rather than discarded. `id` alone names a
  // guest row in any workspace, so `resendPageGuestInvite` filters on the workspace too and answers
  // null for a guest of another one, which lands as the 404 below (#7936).
  const workspaceId = pageScope(req, 'sharing.invite')
  return pageAction(() => {
    const guest = resendPageGuestInvite({
      id: guestId,
      workspaceId,
      expiresAt: Date.now() + GUEST_INVITE_TTL_MS,
    })
    if (!guest) notFound('Guest')
    return Response.json({ guest })
  })
})
