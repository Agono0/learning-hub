/**
 * POST /api/calendar-feed-tokens/:id/rotate — a new address for the same feed.
 *
 * The old address stops answering at once, so this is also the recovery path for an owner who lost
 * theirs. The new address comes back in this one response.
 *
 * Access: requirePrincipal is the first call.
 */
import { feedAddress, newFeedToken } from '@learning-hub/core/calendar-feed'
import { listFeedTokens, rotateFeedToken } from '@learning-hub/db/repos/calendar-feed-tokens'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

type Context = { params: Promise<{ id: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const token = newFeedToken()
  const feed = rotateFeedToken(id, token)
  if (!feed) throw new ApiError(404, 'No such feed address', undefined, 'feed_not_found')
  return Response.json({ ok: true, feed, address: feedAddress(token), feeds: listFeedTokens() })
})
