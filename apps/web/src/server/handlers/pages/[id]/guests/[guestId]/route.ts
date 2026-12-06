/**
 * DELETE /api/pages/[id]/guests/[guestId]?workspaceId= — remove a guest; their page access ends in
 * the same call, and their open sessions stop within a minute (PGS-325).
 */
import { removePageGuest } from '@learning-hub/db/repos/page-guests'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageAction, pageScope } from '../../../_collab'

type Context = { params: Promise<{ id: string; guestId: string }> }

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { guestId } = await ctx.params
  pageScope(req, 'sharing.invite')
  return pageAction(() => {
    if (!removePageGuest(guestId)) notFound('Guest')
    return Response.json({ removed: true })
  })
})
