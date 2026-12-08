/**
 * Tasks handlers batch C (S3-18) — worklog rollups.
 *
 * GET /api/tasks-worklog?from=YYYY-MM-DD&to=YYYY-MM-DD (defaults: the last
 * 7 days ending today) — per-day and per-task tracked-time rollups computed
 * from the append-only session log (S3-28's history view reads this; the
 * leaf-only/week-depth math upgrades in S3-88 without changing this shape).
 *
 * Each per-task row also carries the task's `projectId` and `parentId` (#6495), so a caller can sum
 * by project and can tell a parent row from a leaf; the sums themselves are unchanged.
 */
import { calendarDay } from '@/lib/query-params'
import { getTaskItem, listTimeLogs } from '@learning-hub/db/repos/tasks'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { z } from 'zod'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  from: calendarDay.optional(),
  to: calendarDay.optional(),
})

/** YYYY-MM-DD of `n` days before `now` (UTC calendar). */
function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const from = q.from ?? daysAgo(6)
  const to = q.to ?? daysAgo(0)

  // The caller's own tracked time (#2421): this route scoped nothing, so the worklog page and its
  // export answered with every workspace's sessions beside a task list the caller could see.
  const logs = listTimeLogs({ from, to, workspaceId: writeScope(principal).workspaceId })

  const perDay = new Map<string, number>()
  const perTask = new Map<number, number>()
  for (const log of logs) {
    perDay.set(log.day, (perDay.get(log.day) ?? 0) + log.sessionMs)
    perTask.set(log.taskId, (perTask.get(log.taskId) ?? 0) + log.sessionMs)
  }

  const tasks = [...perTask.entries()]
    .map(([taskId, ms]) => {
      const item = getTaskItem(taskId)
      return {
        taskId,
        title: item?.title ?? null,
        // The task's project and parent: a per-project rollup needs a bucket per row, and the
        // leaf-only math needs to know which rows are parents. Neither was on the payload (#6495).
        projectId: item?.projectId ?? null,
        parentId: item?.parentId ?? null,
        totalMs: ms,
      }
    })
    .sort((a, b) => b.totalMs - a.totalMs)

  return Response.json({
    from,
    to,
    totalMs: logs.reduce((sum, l) => sum + l.sessionMs, 0),
    perDay: [...perDay.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([day, ms]) => ({ day, totalMs: ms })),
    perTask: tasks,
    logCount: logs.length,
  })
})
