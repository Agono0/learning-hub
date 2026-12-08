/**
 * /api/cards/:id/restore-version — put an old version's words back (spec 10.106 CVH-002).
 *
 * A restore is an edit, not time travel: the current content is recorded as a `restore` version
 * first, then the card's content and format become the old version's. Stability, difficulty and the
 * due date are untouched, so a wording change never resets memory.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { restoreCardVersion } from '@learning-hub/db/repos/card-versions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardReachable } from '@/server/deck-scope'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({ versionId: z.number().int().positive() }).strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const url = new URL(req.url)
  const cardId = Number(url.pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!Number.isInteger(cardId) || cardId <= 0) throw new ApiError(400, 'bad card id')
  // The id comes from the address, so `content.edit` says the caller may edit and nothing about this
  // card (#7778). A card in another workspace answers the 404 a missing one gets, before the write.
  requireCardReachable(principal, cardId)
  const body = await readJson(req, bodySchema)
  const result = restoreCardVersion(cardId, body.versionId)
  if (!result.ok) throw new ApiError(404, 'version not found')
  return Response.json({ ok: true, card: result.card })
})
