/**
 * /api/focus/moves/:id/claim - the other device takes the session (F22).
 *
 * A claim and not a read, because two tabs of the same person both polling must not both start the
 * session: the first claim wins, and the second is told the move is taken instead of being handed the
 * same session. The claim is conditional on the column still being null, so a lost race answers the
 * same thing a lost read does.
 */
import { claimMove } from '@learning-hub/db/repos/focus-session-moves'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

/** POST /api/focus/moves/:id/claim - take the move, or learn that it is gone. */
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const { id } = await ctx.params
  const result = claimMove(id, principal.actorId, Date.now())
  if (!result.ok) {
    throw new ApiError(
      result.reason === 'missing' ? 404 : 409,
      result.reason === 'missing' ? 'No such move' : 'That move was already taken',
      undefined,
      result.reason,
    )
  }
  return Response.json({ ok: true, move: result.move })
})
