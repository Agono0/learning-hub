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

/** The characters that make a spreadsheet treat a cell as a formula rather than as text. */
const FORMULA_LEADERS = ['=', '+', '-', '@', '\t', '\r'] as const

/**
 * RFC 4180: quote a field when it carries a comma, quote or newline, and keep a cell a spreadsheet
 * would evaluate literal first.
 *
 * Exported so the rule is testable without a database. The task title is the only caller-supplied
 * field in an exported row, so it is the only one that goes through here.
 */
export function csvField(raw: string): string {
  const evaluated = FORMULA_LEADERS.some((leader) => raw.startsWith(leader))
  const value = evaluated ? `'${raw}` : raw
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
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
