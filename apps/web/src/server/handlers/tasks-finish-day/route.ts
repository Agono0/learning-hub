/**
 * Tasks handlers batch C (S3-18) — finish-day.
 *
 * POST /api/tasks-finish-day `{ day?, zone? }` (default: the reader's day in `zone`, else UTC) — the
 * S3-29 flow's data pass, all in one response:
 * - `completedThatDay`: tasks whose `doneAt` falls on the day;
 * - `trackedMs` for the day;
 * - `stillOpenForDay`: open tasks due that day (the plan-tomorrow prompt);
 * - `archive`: the S3-11 auto-archive pass applied (young/old tiers).
 */
import { dayKeyInZone } from '@learning-hub/core/time-prefs/zone'
import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import { listTaskItems, runArchivePass, sumTimeLogs } from '@learning-hub/db/repos/tasks'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { taskErrorResponse } from '../tasks/_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  day: calendarDay.optional(),
  /** The reader's zone. The day boundary is theirs, not the server's (#3143). */
  zone: z.string().min(1).max(64).optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  try {
    const body = await readJson(req, bodySchema)
    const zone = body.zone ?? 'UTC'
    const day = body.day ?? dayKeyInZone(new Date(), zone)

    // Done tasks whose completion landed on the day (includeDone bypasses
    // the default open-only scope; archived tier rows are irrelevant here).
    const completedThatDay = listTaskItems({
      projectId: 'any',
      parentId: 'any',
      includeDone: true,
      includeWontdo: true,
      // `doneAt` is an instant, so its own date prefix answers a UTC question: read the instant in
      // the caller's zone and compare day keys, or a completion at 01:30 in Cairo lands on the day
      // before the one the reader closed out (#3143).
    }).filter((t) => t.isDone && t.doneAt != null && dayKeyInZone(new Date(t.doneAt), zone) === day)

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
