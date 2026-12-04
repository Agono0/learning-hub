/**
 * /api/planner/day-store — the three planner documents the day surfaces read and write whole
 * (spec 08.05, AMB-501/504/506). `apps/web/src/lib/planner-day.ts` is the only caller: it PUTs one
 * document whenever a toggle changes and GETs them all on mount, so a guard time set on a phone shows
 * up on the laptop. The local copy is written first and stays authoritative when this route is
 * unreachable, which is why nothing here decides a value.
 *
 * The keys are the contract: the client maps each one to its own localStorage key and ignores a key it
 * does not know, so an unknown key here would be a silent write. A value is stored as the JSON the
 * client sent and read back parsed, so it reads back what it wrote.
 */
import { z } from 'zod'
import { plannerDayStoreRepo } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  key: z.enum(['energyFit', 'guard', 'windows']),
  value: z.unknown(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const entries = plannerDayStoreRepo.listPlannerDayStore().flatMap((row) => {
    try {
      return [{ key: row.key, value: JSON.parse(row.value) as unknown }]
    } catch {
      // A row written by something other than this route is not a document the client can read.
      return []
    }
  })
  return Response.json({ ok: true, entries })
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const stored = plannerDayStoreRepo.setPlannerDayValue(body.key, JSON.stringify(body.value))
  return Response.json({
    ok: true,
    entry: { key: stored.key, value: body.value, updatedAt: stored.updatedAt },
  })
})
