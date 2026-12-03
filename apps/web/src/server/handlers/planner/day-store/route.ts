/**
 * /api/planner/day-store - the planner day documents the owner keeps (spec 08.05, AMB-501/504/506).
 *
 * GET  -> every stored document, parsed, with the time each was last written.
 * PUT  { key, value } -> store one document exactly as sent and return it.
 *
 * Three keys and no more: the fitted energy curve, the night guard preferences and the exam windows.
 * A key outside that list is refused rather than stored, so this route cannot become a general blob
 * store, and the value is capped so one write cannot fill the row. The shape of each document is
 * checked by the client that owns it (`apps/web/src/lib/planner-day.ts`), which is where the fallback
 * rules already live; this route stores what it is given and hands it back unchanged.
 */
import { z } from 'zod'
import { plannerDayStoreRepo } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const KEYS = ['energyFit', 'guard', 'windows'] as const
export type PlannerDayKey = (typeof KEYS)[number]

const VALUE_MAX_CHARS = 20_000

const writeSchema = z.object({
  key: z.enum(KEYS),
  value: z.unknown(),
})

/** GET /api/planner/day-store */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const entries = plannerDayStoreRepo.listPlannerDayStore().map((row) => {
    let value: unknown = null
    try {
      value = JSON.parse(row.value)
    } catch {
      // A row that does not parse is reported as null rather than failing the whole read; the client
      // then falls back to its default for that key, which is what it does for a missing row too.
      value = null
    }
    return { key: row.key, value, updatedAt: row.updatedAt }
  })
  return Response.json({ ok: true, entries })
})

/** PUT /api/planner/day-store { key, value } */
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, writeSchema)
  const serialized = JSON.stringify(body.value ?? null)
  if (serialized.length > VALUE_MAX_CHARS) {
    throw new ApiError(413, 'That document is too large to store')
  }
  const row = plannerDayStoreRepo.setPlannerDayValue(body.key, serialized)
  return Response.json({ ok: true, key: row.key, value: body.value ?? null, updatedAt: row.updatedAt })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'workspace-member' } as const
