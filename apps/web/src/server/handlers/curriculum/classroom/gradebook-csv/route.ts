/**
 * GET /api/curriculum/classroom/gradebook-csv?courseId= : the cohort gradebook as a CSV
 * a spreadsheet opens with no conversion (LMS-054). UTF-8 with a byte order mark so Arabic names
 * open correctly, one column per assignment in course order, and an empty cell where there is no
 * released mark, never a zero. The file name carries the course and the date, and the response says
 * the file is a snapshot. Learners appear by account id only: the file has no name column until the
 * roster carries display names.
 *
 * The total is the sum of the released marks the learner has, in points. It is not the weighted
 * course total on the gradebook screen, and the header says so.
 */
import {
  SNAPSHOT_NOTE,
  fileName,
  gradebookCsv,
  type ExportRow,
} from '@learning-hub/core/teaching/export'
import { contentDisposition } from '@learning-hub/core/export'
import { withRoute } from '@/lib/api'
import { classroomStaff, cohortSnapshot, courseTitle, readCourseId } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  await courseActor(req, 'content.read')
  const courseId = readCourseId(req)
  await classroomStaff(req, courseId, 'grade')
  const exportedAt = new Date()
  const snapshot = cohortSnapshot(courseId)
  const columns = snapshot.assignments.map((a) => ({ itemId: String(a.id), label: a.title }))
  const rows: ExportRow[] = snapshot.learners.map((learner) => {
    const marks: Record<string, number | null> = {}
    let total = 0
    for (const a of snapshot.assignments) {
      const points = learner.marks.get(a.id) ?? null
      marks[String(a.id)] = points
      total += points ?? 0
    }
    return { handle: learner.userId, displayName: learner.userId, marks, total }
  })
  const title = courseTitle(courseId)
  const csv = gradebookCsv({
    cohortName: title,
    exportedAt,
    columns,
    rows,
    includeNames: false,
    hasBand: false,
  })
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': contentDisposition(fileName(title, exportedAt)),
      'x-gradebook-note': SNAPSHOT_NOTE,
      'cache-control': 'no-store',
    },
  })
})
