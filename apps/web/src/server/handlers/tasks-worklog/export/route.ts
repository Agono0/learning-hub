/**
 * Tasks handlers batch C (S3-18) — CSV export.
 *
 * GET /api/tasks-worklog/export?from=YYYY-MM-DD&to=YYYY-MM-DD — one row per
 * tracked session (`task_id,title,day,minutes,source,started_at`), RFC 4180
 * quoting on the title, as `text/csv` attachment (the Worklog page's export
 * button and S3-28's inline corrections both consume the same log source).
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

/** RFC 4180: quote a field when it carries a comma, quote, CR or newline. */
function csvField(value: string): string {
  // A cell a spreadsheet would evaluate is not text: a leading =, +, - or @ stays literal.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  // The same scope as the page it exports (#2421): a CSV is the leak with a filename on it.
  const logs = listTimeLogs({ from: q.from, to: q.to, workspaceId: writeScope(principal).workspaceId })

  const header = 'task_id,title,day,minutes,source,started_at'
  const lines = logs.map((log) => {
    const title = getTaskItem(log.taskId)?.title ?? ''
    return [
      String(log.taskId),
      csvField(title),
      log.day,
      String(Math.round(log.sessionMs / 60_000)),
      log.source,
      log.startedAt ?? '',
    ].join(',')
  })

  const body = [header, ...lines].join('\r\n')
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="worklog-${q.from ?? 'all'}-${q.to ?? 'all'}.csv"`,
    },
  })
})
