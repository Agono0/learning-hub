/**
 * /api/planner/blocks/:id — one planned study block, for starting a focus session from it (F14,
 * spec 08 file 27 AMB-2702).
 *
 * GET   → { ok, block }  the stored row, so the focus screen can prefill the task and the length
 *         and read whether a session already runs on it. Unknown id answers 404.
 * PATCH { status: 'in-progress' } → { ok, block, previousStatus }  marks the block as started. The
 *         previous status comes back so a second session on the same block is told apart from a
 *         first one by the write itself. Only the start is written here; ending a session is the
 *         write-back's. Times, partial seconds and actual seconds are never changed by it.
 * PATCH { writeBack: { recordId } } → { ok, block, key }  a session record writes itself back (F15).
 *         The seconds are read from the kept records that name this block, not added to it, so the
 *         same record twice changes nothing: the key is `session:<recordId>:write-back`. A normal
 *         end marks the block done with `actual_seconds`; an early end leaves it in progress with
 *         `partial_seconds`. Start and end minutes are never changed. A deleted block answers 404
 *         and is not recreated; its record keeps `block_id`, which is what makes its minutes read
 *         as unassigned for the day.
 */
import { z } from 'zod'
import {
  blockSessionTotals,
  getPlannedBlock,
  setPlannedBlockStatus,
} from '@learning-hub/db/repos/planned-blocks'
import { getSessionRecord } from '@learning-hub/db/repos/sessions'
import { BLOCK_IN_PROGRESS } from '@learning-hub/core/focus/plan-handoff/block-mapper'
import { writeBack, writeBackState } from '@learning-hub/core/focus/plan-handoff/write-back'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const patchSchema = z.union([
  z.object({ status: z.literal(BLOCK_IN_PROGRESS) }).strict(),
  z.object({ writeBack: z.object({ recordId: z.string().min(1).max(80) }).strict() }).strict(),
])

type Params = { params: Promise<{ id: string }> }

async function blockId(ctx: unknown): Promise<number> {
  const { id } = await (ctx as Params).params
  if (!/^\d{1,12}$/.test(id)) throw new ApiError(404, 'Block not found')
  return Number(id)
}

/** GET /api/planner/blocks/:id */
export const GET = withRoute(async (req: Request, ctx?: unknown) => {
  requirePrincipal(req)
  const block = getPlannedBlock(await blockId(ctx))
  if (!block) throw new ApiError(404, 'Block not found')
  return Response.json({ ok: true, block })
})

/** PATCH /api/planner/blocks/:id { status: 'in-progress' } */
export const PATCH = withRoute(async (req: Request, ctx?: unknown) => {
  requirePrincipal(req)
  const id = await blockId(ctx)
  const body = await readJson(req, patchSchema)
  if ('writeBack' in body) {
    const record = getSessionRecord(body.writeBack.recordId)
    if (!record || record.blockId !== String(id)) throw new ApiError(409, 'Record is not on block')
    const totals = blockSessionTotals(id)
    const state = writeBackState(totals.anyFullLength)
    const done = state === 'done'
    const plan = writeBack({
      blockId: String(id),
      recordId: record.id,
      actualSeconds: totals.seconds,
      plannedMinutes: record.plannedMinutes,
      editedByHand: false,
    })
    const result = setPlannedBlockStatus(id, state, {
      times: done
        ? { actualSeconds: totals.seconds, partialSeconds: null }
        : { partialSeconds: totals.seconds, actualSeconds: null },
    })
    if (!result) throw new ApiError(404, 'Block not found')
    return Response.json({ ok: true, block: result.block, key: plan.idempotencyKey })
  }
  const written = setPlannedBlockStatus(id, body.status)
  if (!written) throw new ApiError(404, 'Block not found')
  return Response.json({ ok: true, block: written.block, previousStatus: written.previousStatus })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'workspace-member' } as const
