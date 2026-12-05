/**
 * Tasks handlers batch C (S3-18) — finish-day.
 *
 * POST /api/tasks-finish-day `{ day?, zone? }` — the S3-29 flow's data pass, all in
 * one response. The day is the reader's calendar day (#2593): the caller sends the
 * zone its calendar prefs resolve to, and the day defaults to today in that zone.
 * - `completedThatDay`: tasks whose `doneAt` falls on the day;
 * - `trackedMs` for the day;
 * - `stillOpenForDay`: open tasks due that day (the plan-tomorrow prompt);
 * - `archive`: the S3-11 auto-archive pass applied (young/old tiers).
 */
import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import { dayKeyInZone, detectDeviceZone, isValidZone } from '@learning-hub/core'
import { listTaskItems, runArchivePass, sumTimeLogs } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { stampOnDay } from '@/lib/task-day'
import { taskErrorResponse } from '../tasks/_shared'

const bodySchema = z.object({
  day: calendarDay.optional(),
  /** The reader's IANA zone. A day boundary is theirs, and only the caller knows it. */
  zone: z.string().max(64).refine(isValidZone, 'unknown time zone').optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  try {
    const body = await readJson(req, bodySchema)
    // A caller that names no zone gets the server's own, which on a single-owner install is the
    // reader's; UTC here would be a guess about where the reader is, not a boundary.
    const zone = body.zone ?? detectDeviceZone()
    const day = body.day ?? dayKeyInZone(new Date(), zone)

    // Done tasks whose completion landed on the day (includeDone bypasses
    // the default open-only scope; archived tier rows are irrelevant here).
    const completedThatDay = listTaskItems({
      projectId: 'any',
      parentId: 'any',
      includeDone: true,
      includeWontdo: true,
    }).filter((t) => t.isDone && stampOnDay(t.doneAt, day, zone))

    const stillOpenForDay = listTaskItems({
      projectId: 'any',
      parentId: 'any',
    }).filter((t) => t.due?.startsWith(day) === true && !t.dueWithTime)

    const trackedMs = sumTimeLogs({ from: day, to: day })
    const archive = runArchivePass(undefined, new Date().toISOString())

    return Response.json({
      day,
      zone,
      completedThatDay: completedThatDay.map((t) => ({ id: t.id, title: t.title })),
      trackedMs,
      stillOpenForDay: stillOpenForDay.map((t) => ({ id: t.id, title: t.title, due: t.due })),
      archive,
    })
  } catch (err) {
    return taskErrorResponse(err)
  }
})
