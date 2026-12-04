/**
 * /api/shared/plan/:token/copy — a viewer copies a shared plan into their own planner (19.14, PLN-232
 * rules 4 and 5).
 *
 * Copy is off unless the owner turned it on, and a countdown has no plan to copy. The copy carries no
 * share id, plan id or owner id from the source: `copySharedPlan` builds it from the payload the
 * viewer was allowed to see, so nothing outside the scope can travel with it.
 *
 * Where it lands: this install keeps one saved weekly template, so a copy replaces it, and only when
 * the request says so (`confirmReplace`). Without that flag the route answers 409 `plan-exists` and
 * writes nothing, so a copy can never quietly destroy a plan the person built. The blocks are placed
 * in order, one per weekday from Sunday, because the shared payload carries no weekday; the screen
 * says the copy is a starting template and the planner can rebuild it from courses at any time.
 */
import { z } from 'zod'
import { copySharedPlan, resolveShareRequest } from '@learning-hub/core/share/plan-view'
import { hashShareToken } from '@learning-hub/core/share/plan-share'
import type { WeeklyPlan } from '@learning-hub/core/study-plan'
import {
  findPlanShareByTokenHash,
  getSavedStudyPlan,
  listPlanInvites,
  saveStudyPlan,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { planSnapshot, todayFrom } from '@/server/handlers/shared-plan/_shared'

type TokenContext = { params: Promise<{ token: string }> }

const copySchema = z.object({ confirmReplace: z.boolean().default(false) }).strict()

/** POST /api/shared/plan/:token/copy */
export const POST = withRoute(async (req: Request, ctx: TokenContext) => {
  const { actorId } = requirePrincipal(req)
  const { token } = await ctx.params
  const body = await readJson(req, copySchema).catch(() => ({ confirmReplace: false }))
  const now = Date.now()
  const share = findPlanShareByTokenHash(hashShareToken(token))
  if (!share) return errorJson({ error: 'not-found', code: 'not-found' }, 404)
  const lookup = resolveShareRequest([share], listPlanInvites([share.id]), {
    token,
    now,
    signedInHandle: actorId,
    isGroupMember: () => false,
  })
  if (!lookup.found) return errorJson({ error: 'not-found', code: 'not-found' }, 404)
  const saved = getSavedStudyPlan()
  if (!saved) return errorJson({ error: 'not-found', code: 'not-found' }, 404)
  if (!body.confirmReplace) {
    return errorJson({ error: 'plan-exists', code: 'plan-exists' }, 409)
  }

  const result = copySharedPlan(
    lookup.share,
    planSnapshot(saved),
    actorId,
    'copy',
    todayFrom(req),
    lookup.mode,
  )
  if (!result.ok) return errorJson({ error: result.refusal, code: result.refusal }, 409)

  const blocks = result.plan.blocks.map((b, i) => ({
    day: i % 7,
    minutes: b.dailyTarget ?? 0,
    courseId: null,
    label: b.title,
  }))
  const weeklyMinutes = blocks.reduce((n, b) => n + b.minutes, 0) || 60
  const plan: WeeklyPlan = { weeks: 1, weeklyMinutes, restDay: null, blocks }
  saveStudyPlan({ weeklyMinutes, restDay: null, plan })
  return Response.json({ copied: true, title: result.plan.title, blocks: blocks.length }, { status: 201 })
})
