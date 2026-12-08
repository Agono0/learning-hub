/**
 * The one delete answer for a course (LMS-183). A course with a certificate, a submission or an
 * exam attempt is never deleted and the refusal names every reason; a course that other courses
 * require is refused with their identifiers; an empty course deletes with a count of what goes.
 */
import { listCoursePrerequisites } from '@learning-hub/db/repos/course-dependencies'
import { courseWorkspaceId, deleteCourse } from '@learning-hub/db/repos/curriculum'
import { courseRecords, lifecycleOf } from '@learning-hub/db/repos/lifecycle'
import { canDeleteCourse, deleteGuard } from '@learning-hub/core/courses'
import { callerRefusal } from '@/server/authority'

export async function courseDeleteResponse(req: Request, courseId: number): Promise<Response> {
  const refusal = callerRefusal(req)
  if (refusal) return refusal
  if (!Number.isInteger(courseId) || courseId <= 0) {
    return Response.json({ ok: false, error: 'bad_request' }, { status: 400 })
  }
  if (lifecycleOf(courseId) === null) {
    return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  }
  const records = courseRecords(courseId)
  const guard = deleteGuard(records)
  if (!guard.ok) {
    return Response.json(
      {
        ok: false,
        error: guard.code,
        detail: { code: guard.code, reasons: guard.reasons, summary: records },
      },
      { status: 409 },
    )
  }
  const dependents = canDeleteCourse(String(courseId), listCoursePrerequisites())
  if (!dependents.allowed) {
    return Response.json(
      {
        ok: false,
        error: 'course_has_dependents',
        detail: { code: 'course_has_dependents', dependents: dependents.dependents },
      },
      { status: 409 },
    )
  }
  if (!deleteCourse({ workspaceId: courseWorkspaceId(courseId) }, courseId)) {
    return Response.json({ ok: false, error: 'course_changed' }, { status: 409 })
  }
  return Response.json({ ok: true, summary: records, line: guard.line })
}
