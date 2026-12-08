/**
 * Tasks handlers batch D (S3-19 / S3-92) — one repeat config.
 * PATCH  /api/tasks-repeat-cfgs/[id] — partial repeat-input patch.
 * DELETE /api/tasks-repeat-cfgs/[id] — referencing tasks become one-off
 *        (repeatCfgId nulled; SP's "remove repeat").
 */
import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import { deleteRepeatCfgRow, getRepeatCfg, updateRepeatCfgRow } from '@learning-hub/db/repos/tasks'
import { readJson, withRoute } from '@/lib/api'
import { routeId, taskErrorResponse, type IdContext } from '../../tasks/_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patchSchema = z.object({
  title: z.string().max(200).nullable().optional(),
  cycle: z.enum(['d', 'w', 'm', 'y']).optional(),
  interval: z.number().int().min(1).max(999).optional(),
  startDate: calendarDay.optional(),
  endDate: calendarDay.nullable().optional(),
  skipDates: z.array(calendarDay).optional(),
  reAnchor: z.enum(['scheduled', 'completion', 'postponed']).optional(),
})

/** GET /api/tasks-repeat-cfgs/[id]. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.read' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const cfg = getRepeatCfg(id)
  if (!cfg) return Response.json({ error: 'Repeat config not found' }, { status: 404 })
  return Response.json({ repeatCfg: cfg })
})

/** PATCH /api/tasks-repeat-cfgs/[id]. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  try {
    const body = await readJson(req, patchSchema)
    const cfg = updateRepeatCfgRow(id, body)
    if (!cfg) return Response.json({ error: 'Repeat config not found' }, { status: 404 })
    return Response.json({ repeatCfg: cfg })
  } catch (err) {
    return taskErrorResponse(err)
  }
})

/** DELETE /api/tasks-repeat-cfgs/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const deleted = deleteRepeatCfgRow(id)
  if (!deleted) return Response.json({ error: 'Repeat config not found' }, { status: 404 })
  return Response.json({ deleted: true })
})
