/**
 * /api/planner/blocks/:id — one planned study block, for starting a focus session from it (F14,
 * spec 08 file 27 AMB-2702).
 *
 * GET   → { ok, block }  the stored row, so the focus screen can prefill the task and the length
 *         and read whether a session already runs on it. Unknown id answers 404.
 * PATCH { status: 'in-progress' } → { ok, block, previousStatus }  marks the block as started. The
 *         previous status comes back so a second session on the same block is told apart from a
 *         first one by the write itself. Only the start is written here; ending a session is the
 *         write-back's. Times, partial seconds and actual seconds are never changed.
 */
import { z } from 'zod'
import { getPlannedBlock, setPlannedBlockStatus } from '@learning-hub/db'
import { BLOCK_IN_PROGRESS } from '@learning-hub/core/focus/plan-handoff/block-mapper'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const patchSchema = z.object({ status: z.literal(BLOCK_IN_PROGRESS) }).strict()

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
  const written = setPlannedBlockStatus(id, body.status)
  if (!written) throw new ApiError(404, 'Block not found')
  return Response.json({ ok: true, block: written.block, previousStatus: written.previousStatus })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'workspace-member' } as const
