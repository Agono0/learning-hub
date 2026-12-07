/**
 * POST /api/raids/:id/end — ends the raid and writes its result (spec 21 SOC-1404, SOC-1406).
 *
 * The leader actions are `start` and `end` in the rules; a member who is not the leader is refused by
 * the rule, not by a check repeated here. Ending twice is not an error: the second call returns the
 * result the first one wrote, because an ended event's numbers are final.
 */
import { z } from 'zod'
import { endPartyRaid, getEventResult } from '@learning-hub/db/repos/party-raids'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  guildXpBefore: z.number().int().min(0).optional(),
  guildXpGained: z.number().int().min(0).optional(),
})

/** The body an absent or unreadable one stands in for: every field of the schema is optional. */
const EMPTY_BODY: z.infer<typeof bodySchema> = {}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const body = await readJson(req, bodySchema).catch(() => EMPTY_BODY)
  const ended = endPartyRaid(id, {
    guildXpBefore: body.guildXpBefore,
    guildXpGained: body.guildXpGained,
  })
  if (!ended.ok) {
    if (ended.error.code === 'not_found') throw new ApiError(404, 'No such raid')
    throw new ApiError(409, 'That raid cannot be ended', undefined, ended.error.code)
  }
  const stored = getEventResult(id)
  return Response.json({
    id,
    status: ended.record.state.status,
    result: stored
      ? {
          total: stored.total,
          goal: stored.goal,
          met: stored.met,
          membersJoined: stored.membersJoined,
          bonusPercent: stored.bonusPercent,
          computedAt: stored.computedAt,
        }
      : null,
  })
})
