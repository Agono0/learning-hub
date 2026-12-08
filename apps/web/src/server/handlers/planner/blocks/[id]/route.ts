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
 * PATCH { date: 'YYYY-MM-DD' } → { ok, block, moved, from }  moves this one block to that day, at the
 *         earliest free time there that holds its whole length inside the study window (06:00 to
 *         23:00). That is the rule the rebalance already applies to a cross-day move, so a block
 *         moved from here lands where the rest of the app would put it. The row keeps its id, so
 *         this is a move and never a second copy, and the day it left keeps every other block.
 *         `moved: false` means it was already on that day and nothing was written. A block that
 *         already has time on it answers 409 `block_has_time`, because block state never travels
 *         across dates; a day with no room for the block's length answers 409 `no_room_on_day`.
 *         Neither refusal writes anything.
 * DELETE → { ok, id, date }  removes this one block and nothing else. The day-level delete takes the
 *         whole day and the range replace rebuilds it from the weekly template, so a single block
 *         that was imported (or one the learner does not want) had no way out. Session records are
 *         left alone: they keep `block_id`, so their seconds read as unassigned for that day, which
 *         is the same rule the write-back below states for a deleted block. An unknown id answers
 *         404 and writes nothing.
 * PATCH { writeBack: { recordId } } → { ok, block, key }  a session record writes itself back (F15).
 *         The seconds are read from the kept records that name this block, not added to it, so the
 *         same record twice changes nothing: the key is `session:<recordId>:write-back`. A normal
 *         end marks the block done with `actual_seconds`; an early end leaves it in progress with
 *         `partial_seconds`. Start and end minutes are never changed. A deleted block answers 404
 *         and is not recreated; its record keeps `block_id`, which is what makes its minutes read
 *         as unassigned for the day.
 */
import { z } from 'zod'
import { removePlannedBlock } from '@learning-hub/db/repos/planned-block-removal'
import {
  blockSessionTotals,
  getPlannedBlock,
  listPlannedBlocks,
  movePlannedBlock,
  setPlannedBlockStatus,
} from '@learning-hub/db/repos/planned-blocks'
import { freeGapsBetween } from '@learning-hub/core/planner/reschedule'
import { getSessionRecord } from '@learning-hub/db/repos/sessions'
import { BLOCK_IN_PROGRESS } from '@learning-hub/core/focus/plan-handoff/block-mapper'
import { writeBack, writeBackState } from '@learning-hub/core/focus/plan-handoff/write-back'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** The study window a cross-day move places into: the same 06:00 to 23:00 the rebalance uses. */
const STUDY_WINDOW = { startMinute: 360, endMinute: 1380 }

const patchSchema = z.union([
  z.object({ status: z.literal(BLOCK_IN_PROGRESS) }).strict(),
  z.object({ writeBack: z.object({ recordId: z.string().min(1).max(80) }).strict() }).strict(),
  z.object({ date: z.string().regex(DAY_KEY, 'date must be a day key (YYYY-MM-DD)') }).strict(),
])

type Params = { params: Promise<{ id: string }> }

async function blockId(ctx: unknown): Promise<number> {
  const { id } = await (ctx as Params).params
  if (!/^\d{1,12}$/.test(id)) throw new ApiError(404, 'Block not found')
  return Number(id)
}

/** GET /api/planner/blocks/:id */
export const GET = withRoute(async (req: Request, ctx?: unknown) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const block = getPlannedBlock(await blockId(ctx), { seat: blockSeat(principal) })
  if (!block) throw new ApiError(404, 'Block not found')
  return Response.json({ ok: true, block })
})

/** PATCH /api/planner/blocks/:id { status: 'in-progress' } */
export const PATCH = withRoute(async (req: Request, ctx?: unknown) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = await blockId(ctx)
  const body = await readJson(req, patchSchema)
  if ('writeBack' in body) {
    // The record has to be the caller's as well as this block's (#5493). The write-back reads the
    // record's planned length to decide whether the block is done, so a record from another
    // workspace would decide this block's state.
    const workspaceId = writeScope(principal).workspaceId
    const record = getSessionRecord(body.writeBack.recordId, workspaceId)
    if (!record || record.blockId !== String(id)) throw new ApiError(409, 'Record is not on block')
    const totals = blockSessionTotals(id, { workspaceId })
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
      seat: blockSeat(principal),
    })
    if (!result) throw new ApiError(404, 'Block not found')
    return Response.json({ ok: true, block: result.block, key: plan.idempotencyKey })
  }
  if ('date' in body) {
    const block = getPlannedBlock(id, { seat: blockSeat(principal) })
    if (!block) throw new ApiError(404, 'Block not found')
    const from = { date: block.date, startMinute: block.startMinute, endMinute: block.endMinute }
    // A block that has run carries state, and state never travels across dates: moving it would
    // either carry the seconds to a day they were not focused on or silently reset them. Refuse.
    if (block.status !== null || block.partialSeconds !== null || block.actualSeconds !== null) {
      throw new ApiError(
        409,
        'This block already has time on it, so it is not moved to another day',
        undefined,
        'block_has_time',
      )
    }
    if (block.date === body.date) {
      return Response.json({ ok: true, block, moved: false, from })
    }
    const length = block.endMinute - block.startMinute
    const target = listPlannedBlocks(
      { from: body.date, to: body.date },
      { scope: writeScope(principal), seat: blockSeat(principal) },
    )
    const gap = freeGapsBetween(STUDY_WINDOW.startMinute, STUDY_WINDOW.endMinute, target).find(
      (g) => g.endMinute - g.startMinute >= length,
    )
    if (!gap) {
      throw new ApiError(
        409,
        'That day has no free time that holds this block',
        undefined,
        'no_room_on_day',
      )
    }
    const moved = movePlannedBlock(
      id,
      { date: body.date, startMinute: gap.startMinute, endMinute: gap.startMinute + length },
      { seat: blockSeat(principal) },
    )
    if (!moved) throw new ApiError(404, 'Block not found')
    return Response.json({ ok: true, block: moved, moved: true, from })
  }
  const written = setPlannedBlockStatus(id, body.status, { seat: blockSeat(principal) })
  if (!written) throw new ApiError(404, 'Block not found')
  return Response.json({ ok: true, block: written.block, previousStatus: written.previousStatus })
})

/** DELETE /api/planner/blocks/:id — remove this one block, leaving the rest of its day alone. */
export const DELETE = withRoute(async (req: Request, ctx?: unknown) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const removed = removePlannedBlock(await blockId(ctx), { seat: blockSeat(principal) })
  if (!removed) throw new ApiError(404, 'Block not found')
  return Response.json({ ok: true, id: removed.id, date: removed.date })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const
