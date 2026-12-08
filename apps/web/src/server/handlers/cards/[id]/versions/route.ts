/**
 * /api/cards/:id/versions — what this card used to say (spec 10.106 CVH-001).
 *
 * Newest first, with the author, the time and the source of each version, and the cap the list
 * keeps stated beside it so an unbounded history is never implied.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { VERSION_CAP } from '@learning-hub/core/cards/versions'
import { db } from '@learning-hub/db/client'
import { listCardVersions } from '@learning-hub/db/repos/card-versions'
import { cards } from '@learning-hub/db/schema/01-content'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const idSchema = z.coerce.number().int().positive()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const parsed = idSchema.safeParse(url.pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!parsed.success) throw new ApiError(400, 'bad card id')
  const cardId = parsed.data
  const [card] = db.select({ id: cards.id }).from(cards).where(eq(cards.id, cardId)).limit(1).all()
  if (!card) throw new ApiError(404, 'card not found')
  return Response.json({ ok: true, cap: VERSION_CAP, versions: listCardVersions(cardId) })
})
