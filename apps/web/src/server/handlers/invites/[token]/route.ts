/**
 * GET /api/invites/[token] — the state an invite link resolves to
 * (PRM-021): acceptable, expired, revoked or already accepted, with the
 * inviter, the workspace and the role, and never any page content. The
 * token is the credential, so, like the accept route, this route serves a
 * person who has no session yet (the new-account path).
 */
import { getInviteLinkView } from '@learning-hub/db/repos/invites'
import { ApiError, withRoute } from '@/lib/api'

export const access = { public: true, scope: 'possession' } as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ token: string }> }) => {
  const { token } = await ctx.params
  const view = getInviteLinkView({ token })
  if (!view) throw new ApiError(404, 'this invite link is not valid')
  return Response.json(view)
})
