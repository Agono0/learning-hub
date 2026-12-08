/**
 * /api/planner/rebalance: a rebalance the learner inspects before accepting (spec 19.9 PLN-182).
 *
 * POST { action: 'preview', today, lastDay, ceilingItems, restDays? }
 *      The plan's blocks from `today` on, redistributed over the days up to `lastDay` with at most `ceilingItems`
 *      blocks a day. Returns the day diff, the moves, the shortfall with what to offer instead, and a fingerprint of
 *      the plan the preview was made from. Stores nothing.
 * POST { action: 'accept', ...same, fingerprint }
 *      Applies the preview if the plan is still the one it was made from (409 otherwise: preview again). Each moved
 *      block takes the earliest free time that holds it on its new day, 06:00 to 23:00; a move with no room is not
 *      applied and is counted. The blocks are stored in one transaction and one history entry is appended.
 * POST { action: 'refuse', ... }  Does nothing and says so; the plan and its history are untouched.
 *
 * Blocks have no done flag, so only blocks on or after `today` are rebalanced. Nothing here edits a deadline.
 */
import { z } from 'zod'
import {
  ceilingReport,
  validateCeiling,
  type PlannedDay,
} from '@learning-hub/core/study-plan-rules/pace'
import { appendHistory } from '@learning-hub/core/planner/history'
import {
  blocksToItems,
  entryToRow,
  historyFromRows,
  placeMoves,
} from '@learning-hub/core/planner/rebalance-blocks'
import { planDayAdd } from '@learning-hub/core/planner/plan-days'
import { planFingerprint, previewRebalance } from '@learning-hub/core/planner/rebalance'
import { type PlanStoredBlock } from '@learning-hub/core/planner/block-rows'
import { appendPlanHistoryRow, listPlanHistory } from '@learning-hub/db/repos/plan-history'
import { listPlannedBlocks, replacePlannedBlocks } from '@learning-hub/db/repos/planned-blocks'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'
import { ApiError, readJson, withRoute } from '@/lib/api'

const DAY = /^\d{4}-\d{2}-\d{2}$/
const WINDOW = { startMinute: 360, endMinute: 1380 }
/** Blocks this far past `lastDay` are still read, so work that sits after the end date can be pulled back in. */
const READ_PAST_DAYS = 90

const bodySchema = z.object({
  action: z.enum(['preview', 'accept', 'refuse']),
  today: z.string().regex(DAY),
  lastDay: z.string().regex(DAY),
  ceilingItems: z.number().int().min(1).max(20),
  restDays: z.array(z.string().regex(DAY)).max(400).optional(),
  fingerprint: z.string().max(100_000).optional(),
})

/** POST /api/planner/rebalance */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  if (body.lastDay < body.today) throw new ApiError(400, 'The last day cannot be before today')
  // PLN-184: the ceiling is the learner's own and is never raised above the model cap.
  const ceiling = { items: body.ceilingItems, minutes: null }
  const ceilingOk = validateCeiling(ceiling)
  if (!ceilingOk.ok)
    throw new ApiError(400, 'That daily ceiling is not allowed', undefined, ceilingOk.error)
  if (body.action === 'refuse') return Response.json({ ok: true, action: 'refuse', changed: false })

  const readTo = planDayAdd(body.lastDay, READ_PAST_DAYS)
  const seat = blockSeat(principal)
  const stored: PlanStoredBlock[] = listPlannedBlocks(
    { from: body.today, to: readTo },
    { scope: writeScope(principal), seat },
  ).map(
    (r) => ({
      date: r.date,
      startMinute: r.startMinute,
      endMinute: r.endMinute,
      minutes: r.minutes,
      courseId: r.courseId,
      examId: r.examId,
      label: r.label,
      source: r.source,
    }),
  )
  const items = blocksToItems(stored, body.today)
  const input = {
    items,
    today: body.today,
    lastDay: body.lastDay,
    restDays: body.restDays,
    ceilingItems: body.ceilingItems,
  }
  const preview = previewRebalance(input)
  const fingerprint = planFingerprint(items)

  if (body.action === 'preview') {
    return Response.json({
      ok: true,
      action: 'preview',
      preview,
      fingerprint,
      itemCount: items.length,
      // Days already at or over the ceiling before anything moves. Nothing is deleted for being over.
      ceiling: ceilingReport(plannedDays(stored, body.today, body.lastDay), ceiling),
    })
  }

  if (body.fingerprint !== fingerprint) {
    throw new ApiError(
      409,
      'The plan changed after the preview was made. Preview again before accepting.',
    )
  }
  if (preview.moves.length === 0) {
    return Response.json({
      ok: true,
      action: 'accept',
      changed: false,
      applied: 0,
      noRoom: 0,
      preview,
    })
  }
  const placed = placeMoves(stored, preview.moves, WINDOW)
  if (placed.applied.length > 0) {
    replacePlannedBlocks(placed.blocks, { from: body.today, to: readTo }, { seat })
    const history = historyFromRows(listPlanHistory())
    const days = new Set<string>()
    for (const m of placed.applied) {
      days.add(m.from)
      days.add(m.to)
    }
    const next = appendHistory(history, {
      day: body.today,
      kind: 'rebalance-accepted',
      counts: { items: placed.applied.length, days: days.size },
    })
    const entry = next.entries[next.entries.length - 1]!
    appendPlanHistoryRow(
      entryToRow(entry),
      next.entries.map((e) => e.seq),
    )
  }
  return Response.json({
    ok: true,
    action: 'accept',
    changed: placed.applied.length > 0,
    applied: placed.applied.length,
    noRoom: placed.noRoom.length,
    preview,
  })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

/** Planned blocks from `from` to `to` as one row per day, for the ceiling report. */
function plannedDays(blocks: readonly PlanStoredBlock[], from: string, to: string): PlannedDay[] {
  const byDay = new Map<string, PlannedDay>()
  for (const b of blocks) {
    if (b.date < from || b.date > to) continue
    const day = byDay.get(b.date) ?? { day: b.date, items: 0, minutes: 0 }
    day.items += 1
    day.minutes += b.minutes
    byDay.set(b.date, day)
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day))
}
