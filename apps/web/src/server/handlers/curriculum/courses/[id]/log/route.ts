/**
 * /api/curriculum/courses/:id/log — the course change log (spec 21 LMS-167).
 *
 * One row per authoring change, grouped by version so a reader can see what a publish contained,
 * and exportable as CSV with the same fields. Rows are append-only: this route only reads, and
 * there is no write path that edits a row.
 *
 * Access: `requirePrincipal` with `content.read`, so a principal with no grant gets nothing.
 */
import {
  authoringLogCsv,
  authoringLogLine,
  groupAuthoringLog,
} from '@learning-hub/core/authoring/log'
import { listAuthoringLog } from '@learning-hub/db/repos/authoring-log'
import { ApiError, withRoute } from '@/lib/api'
import { classroomStaff } from '@/server/classroom'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  const raw = (await ctx.params).id
  const courseId = Number(raw)
  if (!Number.isInteger(courseId) || courseId <= 0) {
    throw new ApiError(400, 'A course id is required', undefined, 'course_id_required')
  }
  // Who may read a course's authoring log is that course's teaching roster, through `classroomStaff`:
  // the same predicate every course-scoped staff route already uses, so there is one answer to
  // "who teaches this course" rather than a second one written here. The route asked
  // `content.read` with no member door before this, so a member session was refused as an
  // owner-only route before the capability was read (#5163), and a rostered co-teacher was
  // refused the course they teach. `post` is the authoring power: a co-teacher holds it and an
  // assistant does not.
  await classroomStaff(req, courseId, 'post')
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
