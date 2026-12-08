/**
 * /api/planner/blocks — the dated study blocks a plan becomes (spec 19.2 PLN-110, 19.24 PLN-323).
 *
 * GET  ?from=YYYY-MM-DD&to=YYYY-MM-DD  → the stored blocks of that range, day by day, with the
 *      minutes each day holds, and `unassigned`: the seconds focused on blocks that no longer exist.
 * POST { days: [...], gapMinutes?, dryRun? }  → place the saved weekly template into the days the
 *      caller passes (study hours, busy intervals, the earliest minute that may be used today).
 *      `dryRun: true` returns the placement only; otherwise the week is replaced in one transaction
 *      and the response says how many blocks were created and how many were removed.
 *
 * Placement is pure (`placeWeeklyPlan`); this route only reads the saved plan and stores the result.
 * A day that cannot hold what the plan asks for comes back as a shortfall in minutes, and a day with
 * no study hours comes back unavailable rather than with a silent zero (PLN-126 rule 6). Nothing
 * here moves a review date or edits the saved template.
 */
import { z } from 'zod'
import { placeWeeklyPlan } from '@learning-hub/core/planner/place'
import { type WeeklyPlan } from '@learning-hub/core/study-plan'
import {
  listPlannedBlocks,
  replacePlannedBlocks,
  unassignedSecondsByDay,
} from '@learning-hub/db/repos/planned-blocks'
import { getSavedStudyPlan } from '@learning-hub/db/repos/study-plan'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

const rangeSchema = z.object({
  from: z.string().regex(DAY_KEY, 'from must be a day key (YYYY-MM-DD)'),
  to: z.string().regex(DAY_KEY, 'to must be a day key (YYYY-MM-DD)'),
})

const intervalSchema = z.object({
  startMinute: z.number().int().min(0).max(1440),
  endMinute: z.number().int().min(0).max(1440),
})

const daySchema = z.object({
  date: z.string().regex(DAY_KEY, 'date must be a day key (YYYY-MM-DD)'),
  weekday: z.number().int().min(0).max(6),
  startMinute: z.number().int().min(0).max(1440),
  endMinute: z.number().int().min(0).max(1440),
  busy: z.array(intervalSchema).max(50).optional(),
  notBeforeMinute: z.number().int().min(0).max(1440).optional(),
})

const placeSchema = z.object({
  days: z.array(daySchema).min(1).max(31),
  gapMinutes: z.number().int().min(0).max(60).optional(),
  dryRun: z.boolean().optional(),
})

/** GET /api/planner/blocks?from=&to= */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { from, to } = readQuery(req, rangeSchema)
  if (to < from) throw new ApiError(400, 'to must not be before from')
  // The caller's own week (#8209): the seat comes from the principal, never from the request.
  const blocks = listPlannedBlocks(
    { from, to },
    { scope: writeScope(principal), seat: blockSeat(principal) },
  )
  const days = new Map<string, { date: string; minutes: number; blocks: typeof blocks }>()
  for (const block of blocks) {
    const day = days.get(block.date) ?? { date: block.date, minutes: 0, blocks: [] }
    day.minutes += block.minutes
    day.blocks.push(block)
    days.set(block.date, day)
  }
  // Focused seconds whose block is gone, per day (F15): shown as "not on a block", never recreated.
  // The caller's records only (#5493).
  const unassigned = unassignedSecondsByDay(
    { from, to },
    { workspaceId: writeScope(principal).workspaceId },
  )
  return Response.json({ ok: true, from, to, blocks, days: [...days.values()], unassigned })
})

/** POST /api/planner/blocks — place the saved template, then store it unless `dryRun`. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, placeSchema)

  const saved = getSavedStudyPlan()
  if (!saved) {
    throw new ApiError(400, 'Save a study plan before placing blocks')
  }
  const plan = saved.plan as unknown as WeeklyPlan
  const placement = placeWeeklyPlan(plan, body.days, { gapMinutes: body.gapMinutes })

  const dates = body.days.map((d) => d.date).sort()
  const from = dates[0]!
  const to = dates[dates.length - 1]!
  if (body.dryRun) {
    return Response.json({ ok: true, dryRun: true, from, to, ...placement })
  }

  const stored = replacePlannedBlocks(placement.blocks, { from, to }, { seat: blockSeat(principal) })
  return Response.json({ ok: true, dryRun: false, from, to, ...placement, stored })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const
