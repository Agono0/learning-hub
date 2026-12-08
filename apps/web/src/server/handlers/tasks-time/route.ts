/**
 * Tasks handlers batch C (S3-18) — time log reads.
 *
 * GET /api/tasks-time?taskId=&day=&from=&to= — the append-only session
 * history (newest first) plus the filtered total, for the tick indicator
 * (S3-77) and inline worklog corrections (S3-28).
 */
import { calendarDay } from '@/lib/query-params'
import { listTimeLogs, sumTimeLogs } from '@learning-hub/db/repos/tasks'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { z } from 'zod'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  taskId: z.coerce.number().int().positive().optional(),
  day: calendarDay.optional(),
  from: calendarDay.optional(),
  to: calendarDay.optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const filter = {
    taskId: q.taskId,
    day: q.day,
    from: q.from,
    to: q.to,
    // A member's own tracked time, not the install's (#7771).
    workspaceId: writeScope(principal).workspaceId,
  }
  return Response.json({ logs: listTimeLogs(filter), totalMs: sumTimeLogs(filter) })
})
