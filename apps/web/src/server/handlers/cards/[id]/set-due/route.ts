/**
 * /api/cards/:id/set-due — set one card's due date by hand (spec 10.51 RSC-001).
 *
 * `day` is the learner's local day (`YYYY-MM-DD`) and `offsetMinutes` the zone offset the browser
 * reports, so the card comes due when that day opens for the learner. The call without `confirm` is
 * the preview: the old and new due, the shift in days and whether the card is pulled forward before
 * its scheduled day. With `confirm: true` only the due date changes; stability, difficulty, reps and
 * lapses stay, so the next grade schedules normally. The answer carries the snapshot pair for undo.
 *
 * Whose schedule (#6794): the date is set on the caller's own schedule and lands in the caller's own
 * row, so a member moving a card does not move it for anyone else in the workspace.
 *
 * Access: requirePrincipal is the first call.
 */
import { UTC_OFFSET_MAX, UTC_OFFSET_MIN } from '@learning-hub/core/platform-api-envelope'
import { z } from 'zod'
import { planSetDue } from '@learning-hub/core/cards/schedule-actions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readScheduleCard, writeScheduleIf } from '@/server/card-schedule-store'
import { requireCardReachable } from '@/server/deck-scope'
import { seatActor } from '@/server/seat-scope'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const bodySchema = z
  .object({
    day: z.string().min(1).max(10),
    offsetMinutes: z.number().int().min(UTC_OFFSET_MIN).max(UTC_OFFSET_MAX),
    confirm: z.boolean().optional(),
  })
  .strict()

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

  const plan = planSetDue(card.fields, { day: body.day, offsetMinutes: body.offsetMinutes }, now)
  if (!plan.ok) throw new ApiError(422, plan.refusal, undefined, plan.refusal)
  const preview = {
    ok: true,
    cardId,
    day: plan.day,
    oldDue: plan.before.due,
    newDue: plan.after.due,
    shiftDays: plan.shiftDays,
    direction: plan.direction,
    pulledForward: plan.pulledForward,
  }
  if (!body.confirm) return Response.json({ ...preview, ran: false })

  if (!writeScheduleIf(cardId, plan.before, plan.after, { seat, baseline: card.baseline })) {
    throw new ApiError(409, 'card changed', undefined, 'card_changed_since')
  }
  return Response.json({ ...preview, ran: true, undo: { before: plan.before, after: plan.after } })
})
