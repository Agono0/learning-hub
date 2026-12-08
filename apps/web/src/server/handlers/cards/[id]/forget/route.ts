/**
 * /api/cards/:id/forget — forget one card (spec 10.68 FGT-001).
 *
 * The call without `confirm` is the preview: what would be discarded (reviews, lapses, stability)
 * and the state the card would return to. Nothing is written. The call with `confirm: true` runs the
 * same plan and answers a snapshot pair the undo route takes. The review log is not touched, so the
 * card's history stays; content, tags, deck, suspended and bury date stay too.
 *
 * Whose schedule (#6794): the plan is made over the caller's own schedule and the write lands in the
 * caller's own row, so a member forgetting a card forgets it for themselves. `card-schedule-store`
 * names the row; the card's own columns move only for the install's own seat, because every reader
 * that has not been converted still reads them.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { planForget } from '@learning-hub/core/cards/schedule-actions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readScheduleCard, writeScheduleIf } from '@/server/card-schedule-store'
import { requireCardReachable } from '@/server/deck-scope'
import { seatActor } from '@/server/seat-scope'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const bodySchema = z.object({ confirm: z.boolean().optional() }).strict()

function parseId(id: string): number {
  const cardId = Number(id)
  if (!Number.isInteger(cardId) || cardId <= 0) throw new ApiError(400, 'invalid id')
  return cardId
}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const cardId = parseId((await ctx.params).id)
  // A card id in the address is not a workspace: the row has to be one the caller can reach (#7089).
  requireCardReachable(principal, cardId)
  const body = await readJson(req, bodySchema)
  const seat = seatActor(principal)
  const now = new Date()
  const card = readScheduleCard(cardId, { seat, now })
  if (!card) throw new ApiError(404, 'card not found', undefined, 'card_not_found')

  const plan = planForget(card.fields, now)
  if (!plan.ok) throw new ApiError(422, plan.refusal, undefined, plan.refusal)
  const preview = { ok: true, cardId, lost: plan.lost, after: plan.after }
  if (!body.confirm) return Response.json({ ...preview, ran: false })

  if (!writeScheduleIf(cardId, plan.before, plan.after, { seat, baseline: card.baseline })) {
    throw new ApiError(409, 'card changed', undefined, 'card_changed_since')
  }
  return Response.json({ ...preview, ran: true, undo: { before: plan.before, after: plan.after } })
})
