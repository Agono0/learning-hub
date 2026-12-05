/**
 * Tasks handlers batch C (S3-18) — finish-day.
 *
 * POST /api/tasks-finish-day `{ day?, zone? }` (defaults: today in `zone`, and UTC when no zone is
 * given) — the
 * S3-29 flow's data pass, all in one response:
 * - `completedThatDay`: tasks whose `doneAt` falls on the day in the reader's zone (#3143);
 * - `trackedMs` for the day;
 * - `stillOpenForDay`: open tasks due that day (the plan-tomorrow prompt);
 * - `archive`: the S3-11 auto-archive pass applied (young/old tiers).
 */
import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import { dayKeyInZone, isValidZone } from '@learning-hub/core/time-prefs/zone'
import { doneDayInZone } from '@learning-hub/core/tasks/day'
import { listTaskItems, runArchivePass, sumTimeLogs } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { taskErrorResponse } from '../tasks/_shared'

const bodySchema = z.object({
  day: calendarDay.optional(),
  /** The reader's zone. Without it the day is the UTC day, as before #3143. */
  zone: z.string().min(1).max(64).optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  try {
    const body = await readJson(req, bodySchema)
    const zone = isValidZone(body.zone) ? body.zone : 'UTC'
    const day = body.day ?? dayKeyInZone(new Date(), zone)

    // Done tasks whose completion landed on the day (includeDone bypasses
    // the default open-only scope; archived tier rows are irrelevant here).
    const completedThatDay = listTaskItems({
      projectId: 'any',
      parentId: 'any',
      includeDone: true,
      includeWontdo: true,
    }).filter((t) => t.isDone && doneDayInZone(t.doneAt, zone) === day)

    const stillOpenForDay = listTaskItems({
      projectId: 'any',
      parentId: 'any',
    }).filter((t) => t.due?.startsWith(day) === true && !t.dueWithTime)

    const trackedMs = sumTimeLogs({ from: day, to: day })
    const archive = runArchivePass(undefined, new Date().toISOString())

    return Response.json({
      day,
      completedThatDay: completedThatDay.map((t) => ({ id: t.id, title: t.title })),
      trackedMs,
      stillOpenForDay: stillOpenForDay.map((t) => ({ id: t.id, title: t.title, due: t.due })),
      archive,
    })
  } catch (err) {
    return taskErrorResponse(err)
  }
})
