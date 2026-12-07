/**
 * POST /api/raids/:id/join — takes one of the party's places (spec 21 SOC-1404).
 *
 * The member is the caller: the id comes from `requirePrincipal`, never from the body, so a request
 * cannot add somebody else to a party. The limit is the one constant in the rules; a full raid answers
 * 409 with the limit and the number joined, so the page can say why rather than just refusing.
 */
import { z } from 'zod'
import { joinPartyRaid } from '@learning-hub/db/repos/party-raids'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({ alias: z.string().min(1).max(40).optional() })

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // Awaited so the suite's principal mock, which is async, hands over the acting account rather than a promise.
  const principal = await requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const body = await readJson(req, bodySchema).catch(() => ({ alias: undefined }))
  const joined = joinPartyRaid(id, {
    id: principal.actorId,
    alias: body.alias ?? principal.actorId,
  })
  if (!joined.ok) {
    const error = joined.error
    if (error.code === 'not_found') throw new ApiError(404, 'No such raid')
    if (error.code === 'raid_full') {
      return Response.json(
        { error: 'raid_full', limit: error.limit, joined: error.limit },
        { status: 409 },
      )
    }
    // The reason travels as the body's own field: a page can say "you are already in" or "the raid has
    // ended" only if the route names which one, and a generic 409 does not.
    return Response.json({ error: error.code }, { status: 409 })
  }
  return Response.json({
    id,
    joined: joined.rules.joined,
    placesLeft: joined.rules.placesLeft,
    open: joined.rules.open,
    limit: joined.rules.limit,
  })
})
