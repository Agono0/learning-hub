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
 *
 * Whose document (#8197): the scope is the caller's seat, taken from the principal and never from the
 * request, so a member's energy fit is their own row and a member who has not set one reads the
 * install's. The client is unchanged - it names no workspace, and the seat is what decides.
 */
import { z } from 'zod'
import * as plannerDayStoreRepo from '@learning-hub/db/repos/planner-day-store'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatActor, seatScope } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * The largest one of the three documents may be, in bytes of JSON. They are small settings objects
 * (a guard time, a list of exam windows, an energy profile), so 16 KiB is generous for the real
 * thing and small enough that a mistake cannot park a megabyte in a row the client reads whole on
 * every mount.
 */
export const MAX_DAY_STORE_BYTES = 16 * 1024

const bodySchema = z.object({
  key: z.enum(['energyFit', 'guard', 'windows']),
  value: z.unknown(),
})

/**
 * Which documents this caller reads and writes (#8197). A member session names its own seat; the
 * install's own session, and an API key acting for it, name no seat, which is the row the install
 * already has. The workspace comes from the principal and never from the request, so a caller cannot
 * ask for another workspace's document by naming it.
 */
function dayStoreScope(
  req: Request,
  capability: 'content.read' | 'content.edit',
): plannerDayStoreRepo.PlannerDayScope {
  const principal = requirePrincipal(req, { capability, allowMember: true })
  return {
    workspaceId: principal.workspaceId,
    learnerId: seatScope(principal).kind === 'actor' ? seatActor(principal) : null,
  }
}

export const GET = withRoute(async (req: Request) => {
  const scope = dayStoreScope(req, 'content.read')
  const entries = plannerDayStoreRepo.listPlannerDayStore({ scope }).flatMap((row) => {
    try {
      return [{ key: row.key, value: JSON.parse(row.value) as unknown, updatedAt: row.updatedAt }]
    } catch {
      // A row written by something other than this route is not a document the client can read.
      return []
    }
  })
  return Response.json({ ok: true, entries })
})

export const PUT = withRoute(async (req: Request) => {
  // The gate is the first call, as in every route: the scope below resolves the principal, so it has
  // to happen before the body is read.
  const scope = dayStoreScope(req, 'content.edit')
  const body = await readJson(req, bodySchema)
  // Measured on the JSON that will be stored, not on the request: the body cap above is about the
  // request, and this is about the document.
  const serialized = JSON.stringify(body.value)
  if (Buffer.byteLength(serialized) > MAX_DAY_STORE_BYTES)
    throw new ApiError(413, 'That document is too large to be one of these', {
      capBytes: MAX_DAY_STORE_BYTES,
    })
  const stored = plannerDayStoreRepo.setPlannerDayValue(body.key, serialized, { scope })
  return Response.json({
    ok: true,
    entry: { key: stored.key, value: body.value, updatedAt: stored.updatedAt },
  })
})
