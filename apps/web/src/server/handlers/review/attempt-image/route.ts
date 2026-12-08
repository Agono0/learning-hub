/**
 * /api/review/attempt-image — Append-only audit of handwritten / sketch card attempts.
 */
import { queryId } from '@/lib/query-params'
import { z } from 'zod'
import { getLatestCardAttemptImage, logCardAttemptImage } from '@learning-hub/db/repos/visual'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInWorkspace } from '@/server/deck-scope'
import { seatActor, seatScope } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'study.state'],
} as const

/**
 * NEW limit, added with the request-size hardening: before it, imageData had no maximum at all
 * (only the then-default body cap). 8M characters of base64 PNG data URL is far above a real
 * handwriting canvas and was approved as a product limit.
 */
const MAX_IMAGE_DATA_CHARS = 8 * 1024 * 1024
/** JSON body cap for this route: the data URL plus a little for the other fields. */
const MAX_ATTEMPT_IMAGE_BODY_BYTES = MAX_IMAGE_DATA_CHARS + 4 * 1024

const attemptImageSchema = z.object({
  cardId: z.number().int().positive(),
  reviewId: z.number().int().positive().optional(),
  imageData: z.string().min(10).max(MAX_IMAGE_DATA_CHARS), // Base64 data URL
})

export const GET = withRoute(async (req: Request) => {
  // A member seat reads its own attempts (#6794). The seat arm admits the session and the filter
  // below decides whose bytes come back: a card's newest attempt is otherwise whoever drew last.
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const url = new URL(req.url)
  const cardId = queryId(url.searchParams, 'cardId')
  if (cardId === null) throw new ApiError(400, 'cardId query parameter required')

  const attempt = getLatestCardAttemptImage(cardId, {
    actorId: seatScope(principal).kind === 'actor' ? principal.actorId : undefined,
  })
  return Response.json({ ok: true, attempt })
})

export const POST = withRoute(async (req: Request) => {
  // A member seat files its own (#6794). `study.state` is held by `editor` for the review surface's
  // sake, and the actor is always recorded, so the row says whose handwriting it is.
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const body = await readJson(req, attemptImageSchema, { maxBytes: MAX_ATTEMPT_IMAGE_BODY_BYTES })
  // An attempt image is filed against a card the caller can reach (#2421).
  requireCardInWorkspace(body.cardId, principal.workspaceId)
  const logged = logCardAttemptImage({
    cardId: body.cardId,
    reviewId: body.reviewId,
    imageData: body.imageData,
    actorId: seatActor(principal),
  })

  return Response.json({ ok: true, logged })
})
