/**
 * /api/planner/deadlines: where the learner's own deadlines stand now (spec 19.9 PLN-180).
 *
 * POST { zone, deadlines: [{ id, label, day, time, kind }], now? }  Returns each deadline's standing (upcoming,
 * today or missed) counted in the learner's zone, the one that binds the plan, and whether a soft deadline may be
 * proposed for moving. Nothing is stored: the learner's deadlines live on their device and the planner never
 * invents one. A hard deadline is never proposed for moving, a missed one is never rolled forward.
 */
import { z } from 'zod'
import {
  bindingDeadline,
  deadlineStanding,
  newDeadline,
  proposeDeadlineMove,
} from '@learning-hub/core/planner/deadlines'
import { isValidZone } from '@learning-hub/core/time-prefs/zone'
import { requirePrincipal } from '@/lib/auth'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { withAccess } from '@/server/route-access'

const bodySchema = z.object({
  zone: z.string().max(64),
  now: z.string().datetime().optional(),
  moveTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  deadlines: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        label: z.string().max(120),
        day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        time: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
          .nullable()
          .optional(),
        kind: z.enum(['hard', 'soft']).optional(),
      }),
    )
    .max(200),
})

/** POST /api/planner/deadlines */
export const access = { public: false, scope: 'workspace-member' } as const

export const POST = withRoute(withAccess(access, async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  if (!isValidZone(body.zone))
    throw new ApiError(400, 'zone must be an IANA zone, such as Africa/Cairo')
  const now = body.now ?? new Date().toISOString()
  let list
  try {
    list = body.deadlines.map((d) => newDeadline(d))
  } catch (e) {
    throw new ApiError(400, e instanceof Error ? e.message : 'Invalid deadline')
  }
  const items = list.map((d) => ({
    ...d,
    standing: deadlineStanding(d, now, body.zone),
    move: body.moveTo ? proposeDeadlineMove(d, body.moveTo, now, body.zone) : null,
  }))
  const binding = bindingDeadline(list, now, body.zone)
  return Response.json({ ok: true, now, deadlines: items, bindingId: binding?.id ?? null })
}))

/** Access declaration (PRM-080): a workspace route, denied by default. */

