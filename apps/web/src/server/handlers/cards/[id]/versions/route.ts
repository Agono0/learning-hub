/**
 * /api/cards/:id/versions — what this card used to say (spec 10.106 CVH-001).
 *
 * Newest first, with the author, the time and the source of each version, and the cap the list
 * keeps stated beside it so an unbounded history is never implied.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { VERSION_CAP } from '@learning-hub/core/cards/versions'
import { listCardVersions } from '@learning-hub/db/repos/card-versions'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardReachable } from '@/server/deck-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const idSchema = z.coerce.number().int().positive()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const parsed = idSchema.safeParse(url.pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!parsed.success) throw new ApiError(400, 'bad card id')
  const cardId = parsed.data
  // The id comes from the address, so the capability says nothing about this row (#7089, #6433): a
  // card in another workspace answers the same 404 as a missing one, and its versions are never read.
  requireCardReachable(principal, cardId)
  return Response.json({ ok: true, cap: VERSION_CAP, versions: listCardVersions(cardId) })
})
