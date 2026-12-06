/**
 * /api/curriculum/courses/:id/log — the course change log (spec 21 LMS-167).
 *
 * One row per authoring change, grouped by version so a reader can see what a publish contained,
 * and exportable as CSV with the same fields. Rows are append-only: this route only reads, and
 * there is no write path that edits a row.
 *
 * Access: `requirePrincipal` with `courses.log.read`, so a principal with no grant gets nothing.
 */
import {
  authoringLogCsv,
  authoringLogLine,
  groupAuthoringLog,
} from '@learning-hub/core/authoring/log'
import { listAuthoringLog } from '@learning-hub/db/repos/authoring-log'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { capability: 'courses.log.read' })
  const raw = (await ctx.params).id
  const courseId = Number(raw)
  if (!Number.isInteger(courseId) || courseId <= 0) {
    throw new ApiError(400, 'A course id is required', undefined, 'course_id_required')
  }
  const rows = listAuthoringLog(courseId)
  const url = new URL(req.url)
  if (url.searchParams.get('format') === 'csv') {
    return new Response(authoringLogCsv(rows), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="course-${courseId}-log.csv"`,
      },
    })
  }
  return Response.json({
    ok: true,
    courseId,
    groups: groupAuthoringLog(rows).map((group) => ({
      version: group.version,
      rows: group.rows.map((row) => ({ ...row, line: authoringLogLine(row) })),
    })),
  })
})
