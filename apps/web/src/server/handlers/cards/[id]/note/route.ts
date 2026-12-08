/**
 * /api/cards/:id/note — the learner's private note on one card (spec 10.47 PNT-001).
 *
 * The note is a margin, not content: it rides `cards.note`, never `cards.content`, so no format
 * renderer, no scheduling computation and no share ever reads it. GET answers the note for the card
 * surfaces; PUT stores one, and a blank body clears it. Neither writes a `revlog` row nor touches any
 * scheduling column, because editing a margin is not a review.
 *
 * Access: requirePrincipal is the first call on both methods.
 */
import { z } from 'zod'
import { NOTE_MAX_LENGTH, normalizeNote } from '@learning-hub/core/cards/note'
import { getCardNote, setCardNote } from '@learning-hub/db/repos/card-note'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardReachable } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const noteSchema = z
  .object({
    /** The note text, or null/blank to clear it. The cap is checked by the core rule, not here. */
    note: z
      .string()
      .max(NOTE_MAX_LENGTH * 4)
      .nullable()
      .optional(),
  })
  .strict()

type Context = { params: Promise<{ id: string }> }

function cardIdOf(id: string): number {
  const cardId = Number(id)
  if (!Number.isInteger(cardId) || cardId <= 0) {
    throw new ApiError(400, 'A card id is required', undefined, 'card_id_required')
  }
  return cardId
}

export const GET = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const cardId = cardIdOf((await ctx.params).id)
  // The card id is in the address: the note belongs to a card in a workspace the caller can reach
  // (#7089), and a card in another workspace answers the same 404 as a missing one.
  requireCardReachable(principal, cardId)
  const row = getCardNote(cardId)
  if (!row) throw new ApiError(404, 'No such card', undefined, 'card_not_found')
  return Response.json({ ok: true, cardId, note: row.note, max: NOTE_MAX_LENGTH })
})

export const PUT = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const cardId = cardIdOf((await ctx.params).id)
  requireCardReachable(principal, cardId)
  const body = await readJson(req, noteSchema)
  const plan = normalizeNote(body.note)
  if (!plan.ok) {
    const message =
      plan.refusal === 'too_long'
        ? `A note holds up to ${NOTE_MAX_LENGTH} characters`
        : 'A note must be text'
    throw new ApiError(422, message, undefined, plan.refusal)
  }
  const row = setCardNote(cardId, plan.note)
  if (!row) throw new ApiError(404, 'No such card', undefined, 'card_not_found')
  return Response.json({ ok: true, cardId, note: row.note, cleared: plan.cleared })
})
