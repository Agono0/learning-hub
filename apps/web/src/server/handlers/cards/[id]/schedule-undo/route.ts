/**
 * /api/cards/:id/schedule-undo — put one card's schedule back after a forget or a hand-set date
 * (spec 10.68 FGT-003).
 *
 * The body carries the snapshot pair the action answered. The restore runs only while the card still
 * holds the `after` snapshot, in one transaction; a card reviewed since is refused with
 * `card_changed_since` and left as it is, because the newer review wins over the undo. A second undo
 * of the same pair is refused the same way, since the card no longer holds `after`.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { planUndo } from '@learning-hub/core/cards/schedule-actions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardReachable } from '@/server/deck-scope'
import { readScheduleCard, writeScheduleIf } from '@/server/card-schedule-store'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const bodySchema = z.object({ before: z.unknown(), after: z.unknown() }).strict()

function parseId(id: string): number {
  const cardId = Number(id)
  if (!Number.isInteger(cardId) || cardId <= 0) throw new ApiError(400, 'invalid id')
  return cardId
}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const cardId = parseId((await ctx.params).id)
  // A card id in the address is not a workspace: the row has to be one the caller can reach (#7089).
  requireCardReachable(principal, cardId)
  const body = await readJson(req, bodySchema)
  const card = readScheduleCard(cardId)
  if (!card) throw new ApiError(404, 'card not found', undefined, 'card_not_found')

  const plan = planUndo(card.fields, { before: body.before, after: body.after })
  if (!plan.ok) {
    throw new ApiError(
      plan.refusal === 'bad_snapshot' ? 400 : 409,
      plan.refusal,
      undefined,
      plan.refusal,
    )
  }
  if (!writeScheduleIf(cardId, card.fields, plan.restore)) {
    throw new ApiError(409, 'card changed', undefined, 'card_changed_since')
  }
  return Response.json({ ok: true, cardId, restored: plan.restore })
})
