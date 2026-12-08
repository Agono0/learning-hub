/**
 * POST /api/highlights/cards (CLP-012)
 *   { deckId, items: [{ highlightId, front, back? }] } (max 50)
 *     -> { created: [{highlightId, cardId}], skippedLinked, skippedInvalid }
 * The learner picks the deck and writes each front; the back defaults to the quote. Each new
 * card is linked to its highlight, so a highlight never gets two cards.
 */
import { z } from 'zod'
import {
  MAX_CARDS_FROM_HIGHLIGHTS,
  createCardsFromHighlights,
} from '@learning-hub/db/repos/annotations'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

const schema = z
  .object({
    deckId: z.number().int().positive(),
    items: z
      .array(
        z
          .object({
            highlightId: z.number().int().positive(),
            front: z.string().max(2000),
            back: z.string().max(4000).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_CARDS_FROM_HIGHLIGHTS),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, schema)
  // The deck the body names is the caller's, or the request is refused (#2421).
  requireDeckInWorkspace(body.deckId, principal.workspaceId)
  const result = createCardsFromHighlights(body.deckId, body.items)
  if (!result) throw new ApiError(404, 'deck not found')
  return Response.json({ ok: true, ...result })
})
