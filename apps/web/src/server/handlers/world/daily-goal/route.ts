/**
 * /api/world/daily-goal — pay the day's study goal once (spec 30/ECO-302).
 * The `daily_study_goal` ledger reason had no writer. The day key names which
 * day to check; the review count and the coin amount come from data, never
 * from the caller, and the day pays once.
 */
import { z } from 'zod'
import { claimDailyStudyGoal, getCoinBalance } from '@learning-hub/db/repos/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const claimSchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const userId = worldUserId(principal)
  const body = await readJson(req, claimSchema)
  const result = claimDailyStudyGoal(body.dateKey, userId)
  return Response.json({
    ok: true,
    dateKey: result.dateKey,
    reviewsToday: result.reviewsToday,
    met: !('unmet' in result),
    applied: result.applied,
    alreadyApplied: result.alreadyApplied,
    balance: getCoinBalance(userId),
  })
})
