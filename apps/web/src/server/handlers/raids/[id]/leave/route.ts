/**
 * POST /api/raids/:id/leave — gives the place back (spec 21 SOC-1404).
 *
 * Only the caller's own place: the member id is the principal's, so leaving on someone's behalf is not
 * an operation this route has.
 */
import { leavePartyRaid } from '@learning-hub/db/repos/party-raids'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // Awaited so the suite's principal mock, which is async, hands over the acting account rather than a promise.
  const principal = await requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const left = leavePartyRaid(id, principal.actorId)
  if (!left.ok) {
    if (left.error.code === 'not_found') throw new ApiError(404, 'No such raid')
    throw new ApiError(409, 'That leave was refused', undefined, left.error.code)
  }
  return Response.json({ id, left: true })
})
