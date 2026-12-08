/**
 * /api/planner/reschedule: auto-rescheduling of the learner's own study blocks, with undo (spec 19.2 PLN-112).
 *
 * POST { action: 'conflict', date, changed: { startMinute, endMinute, from: { startMinute, endMinute } }, window, settings?, dryRun? }
 *      The learner moved the block that sat at `changed.from` to `changed`. Other own blocks it now overlaps shift
 *      to the next free time; a block that cannot fit is reported as `unscheduled` and stays a task, never deleted.
 * POST { action: 'early-finish', date, finished: { startMinute, endMinute }, freedFrom, window, settings?, dryRun? }
 *      The learner finished early. Back-to-back blocks after the freed time move forward and the chain stops at the
 *      first gap of 30 minutes or more.
 * POST { action: 'undo', date, undo }  Restores the blocks the move shifted and leaves the learner's own change.
 *
 * The decisions are pure (`rescheduleOnConflict`, `rescheduleOnEarlyFinish`, `undoReschedule` in core); this route
 * reads the day, calls them, and stores the day in one transaction. `dryRun: true` stores nothing. Meetings come
 * from the caller as `window.busy` and never move. Past days and a block the caller marks pinned never move.
 */
import { z } from 'zod'
import {
  rescheduleOnConflict,
  rescheduleOnEarlyFinish,
  undoReschedule,
  type PlanBlockRow,
} from '@learning-hub/core/planner/reschedule'
import {
  rowsToStored,
  storedToRows,
  type PlanStoredBlock,
} from '@learning-hub/core/planner/block-rows'
import {
  listPlannedBlocks,
  replacePlannedBlocks,
  type PlannedBlockSeat,
} from '@learning-hub/db/repos/planned-blocks'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'
import { ApiError, readJson, withRoute } from '@/lib/api'

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/
const minute = z.number().int().min(0).max(1440)
const interval = z
  .object({ startMinute: minute, endMinute: minute })
  .refine((v) => v.endMinute > v.startMinute, 'end must be after start')

const windowSchema = z.object({
  startMinute: minute,
  endMinute: minute,
  busy: z.array(interval).max(100).default([]),
  notBeforeMinute: minute.optional(),
  past: z.boolean().optional(),
})

const settingsSchema = z
  .object({
    onConflict: z.boolean().optional(),
    onEarlyFinish: z.boolean().optional(),
    skipOnce: z.boolean().optional(),
  })
  .optional()

const date = z.string().regex(DAY_KEY, 'date must be a day key (YYYY-MM-DD)')

const undoSchema = z.object({
  restore: z
    .array(
      z.object({
        id: z.string().max(60),
        taskId: z.number().int(),
        date,
        startMinute: minute,
        endMinute: minute,
        pinned: z.boolean(),
      }),
    )
    .max(100),
  remove: z.array(z.object({ date, startMinute: minute, endMinute: minute })).max(200),
})

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('conflict'),
    date,
    changed: interval.and(z.object({ from: interval })),
    window: windowSchema,
    settings: settingsSchema,
    pinned: z.array(interval).max(100).optional(),
    dryRun: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('early-finish'),
    date,
    finished: interval,
    freedFrom: minute,
    window: windowSchema,
    settings: settingsSchema,
    pinned: z.array(interval).max(100).optional(),
    dryRun: z.boolean().optional(),
  }),
  z.object({ action: z.literal('undo'), date, undo: undoSchema }),
])

function dayBlocks(
  day: string,
  scope: { workspaceId: string | null },
  seat: PlannedBlockSeat,
): PlanStoredBlock[] {
  return listPlannedBlocks({ from: day, to: day }, { scope, seat }).map((b) => ({
    date: b.date,
    startMinute: b.startMinute,
    endMinute: b.endMinute,
    minutes: b.minutes,
    courseId: b.courseId,
    examId: b.examId,
    label: b.label,
    source: b.source,
  }))
}

const same = (
  a: { startMinute: number; endMinute: number },
  b: { startMinute: number; endMinute: number },
) => a.startMinute === b.startMinute && a.endMinute === b.endMinute

function store(day: string, blocks: PlanStoredBlock[], seat: PlannedBlockSeat) {
  return replacePlannedBlocks(blocks, { from: day, to: day }, { seat })
}

/** POST /api/planner/reschedule */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const seat = blockSeat(principal)
  const stored = dayBlocks(body.date, writeScope(principal), seat)

  if (body.action === 'undo') {
    const { rows, meta } = storedToRows(stored)
    const back = undoReschedule(rows, body.undo)
    // Restored rows come from the caller's undo record: their label and course come from the stored blocks
    // of the same course, and a row with no match is refused rather than stored with an invented label.
    const restoreMeta = new Map(meta)
    for (const r of body.undo.restore) {
      const source = [...meta.values()].find((m) => (m.courseId ?? 0) === r.taskId)
      if (source) restoreMeta.set(r.id, source)
    }
    const { blocks, orphans } = rowsToStored(back as PlanBlockRow[], restoreMeta)
    if (orphans.length > 0) {
      throw new ApiError(409, 'The day changed since the move; refresh and try again')
    }
    // A restored block must not land on another block of the day (the learner's own change may now sit there).
    const sorted = [...blocks].sort((a, b) => a.startMinute - b.startMinute)
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i]!.startMinute < sorted[i - 1]!.endMinute) {
        throw new ApiError(409, 'Undo would overlap another block of the day; nothing was changed')
      }
    }
    return Response.json({
      ok: true,
      action: 'undo',
      date: body.date,
      stored: store(body.date, blocks, seat),
      blocks,
    })
  }

  const pins = new Set<string>()
  const pinnedGeometry = body.pinned ?? []
  const { rows: baseRows, meta: baseMeta } = storedToRows(stored)
  for (const r of baseRows) if (pinnedGeometry.some((p) => same(p, r))) pins.add(r.id)

  let result
  let metaOut = baseMeta
  if (body.action === 'conflict') {
    const from = stored.find((b) => same(b, body.changed.from))
    if (!from) throw new ApiError(404, 'No planned block sits where the move started')
    if (body.changed.endMinute - body.changed.startMinute !== from.endMinute - from.startMinute) {
      throw new ApiError(400, 'A move keeps the length of the block')
    }
    const moved: PlanStoredBlock = {
      ...from,
      startMinute: body.changed.startMinute,
      endMinute: body.changed.endMinute,
    }
    const others = stored.filter((b) => b !== from)
    const { rows, meta } = storedToRows([moved, ...others], pins, new Map([[moved, 'changed']]))
    metaOut = meta
    result = rescheduleOnConflict(
      rows,
      'changed',
      { date: body.date, ...body.window },
      body.settings,
    )
  } else {
    const finished = stored.find((b) => same(b, body.finished))
    if (!finished) throw new ApiError(404, 'No planned block sits where the finished task was')
    const { rows, meta } = storedToRows(stored, pins)
    metaOut = meta
    result = rescheduleOnEarlyFinish(
      rows,
      `${finished.startMinute}-${finished.endMinute}`,
      body.freedFrom,
      { date: body.date, ...body.window },
      body.settings,
    )
  }

  const { blocks, orphans } = rowsToStored(result.blocks, metaOut)
  if (orphans.length > 0)
    throw new ApiError(409, 'The day changed while it was being read; try again')

  const changed = result.skippedReason === null
  if (changed && !body.dryRun) store(body.date, blocks, seat)
  return Response.json({
    ok: true,
    action: body.action,
    date: body.date,
    dryRun: body.dryRun === true,
    applied: changed && !body.dryRun,
    skippedReason: result.skippedReason,
    moved: result.moved,
    unscheduled: result.unscheduled,
    summary: result.summary,
    undo: result.undo,
    blocks,
  })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const
