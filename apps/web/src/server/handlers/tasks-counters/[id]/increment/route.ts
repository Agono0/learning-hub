/**
 * Tasks handlers batch D (S3-19 / S3-91) — counter taps.
 *
 * POST /api/tasks-counters/[id]/increment `{ day?, by? }` — upserts the
 * (counter, day) row ADDING `by` (default 1); repeated taps accumulate.
 */
import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import { incrementCounter } from '@learning-hub/db/repos/tasks'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { routeId, taskErrorResponse, type IdContext } from '../../../tasks/_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  day: calendarDay.optional(),
  // Negative values undo taps (spec 16/116 CNW-002); zero changes nothing and is refused.
  by: z
    .number()
    .int()
    .min(-1000)
    .max(1000)
    .refine((n) => n !== 0, 'by cannot be 0')
    .default(1),
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  try {
    const body = await readJson(req, bodySchema)
    const log = incrementCounter(id, body.day ?? new Date().toISOString().slice(0, 10), body.by)
    return Response.json({ log })
  } catch (err) {
    return taskErrorResponse(err)
  }
})
