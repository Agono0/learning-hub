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
import { z } from 'zod'

const querySchema = z.object({
  from: calendarDay.optional(),
  to: calendarDay.optional(),
})

/**
 * RFC 4180: quote a field when it carries a comma, quote, CR or newline.
 *
 * Quoting is not enough on the title, which is the only column carrying text the reader typed: a
 * cell starting with `=`, `+`, `-` or `@` is a formula to Excel, Sheets and LibreOffice whether or
 * not it is quoted, because they strip the quotes before evaluating. So those four, plus a leading
 * tab or CR, are written behind an apostrophe, which every one of those readers treats as "this is
 * text" and does not show.
 */
function csvField(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(guarded) ? `"${guarded.replaceAll('"', '""')}"` : guarded
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const logs = listTimeLogs({ from: q.from, to: q.to })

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
