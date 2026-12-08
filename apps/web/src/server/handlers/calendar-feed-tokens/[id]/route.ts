/**
 * DELETE /api/calendar-feed-tokens/:id — take an address down.
 *
 * The row stays, so the owner's list keeps its history, and the address stops answering at once:
 * the public route only ever looks up a live hash.
 *
 * Access: requirePrincipal is the first call.
 */
import { listFeedTokens, revokeFeedToken } from '@learning-hub/db/repos/calendar-feed-tokens'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.delete' } as const

type Context = { params: Promise<{ id: string }> }

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const feed = revokeFeedToken(id)
  if (!feed) throw new ApiError(404, 'No such feed address', undefined, 'feed_not_found')
  return Response.json({ ok: true, feed, feeds: listFeedTokens() })
})
