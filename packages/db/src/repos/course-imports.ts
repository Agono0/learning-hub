/**
 * Course import runs (spec 20.6 LMS-070). The bundle reader lives in
 * `@learning-hub/core/curriculum`; this file stores the run record and the week's planned blocks
 * are a separate repo (`planned-blocks.ts`).
 *
 * Invariants kept here:
 * - the run row is written inside the caller's import transaction, so a failed import leaves no
 *   run record and a recorded run always has its course;
 * - nothing here publishes a course: imported lessons stay drafts (LMS-070 rule 5).
 */
import { desc } from 'drizzle-orm'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { importCurriculum, type CurriculumImportReport } from './curriculum'
import { courseImports, type CourseImportRow } from '../schema'

export interface CourseImportRecord {
  manifestName: string
  courseId: number | null
  courseSlug: string
  unitCount: number
  lessonCount: number
  skippedCount?: number
  byteSize?: number
  authorId?: string | null
}

/** Write one import run. Call it in the same transaction as the course import itself. */
export function recordCourseImport(
  input: CourseImportRecord,
  opts: { db?: LearningHubDB } = {},
): CourseImportRow {
  const db = opts.db ?? getDb()
  const [row] = db
    .insert(courseImports)
    .values({
      manifestName: input.manifestName,
      courseId: input.courseId,
      courseSlug: input.courseSlug,
      unitCount: input.unitCount,
      lessonCount: input.lessonCount,
      skippedCount: input.skippedCount ?? 0,
      byteSize: input.byteSize ?? 0,
      authorId: input.authorId ?? null,
    })
    .returning()
    .all()
  return row!
}

/** Recent import runs, newest first, for the authoring screen's history line. */
export function listCourseImports(
  opts: { limit?: number; db?: LearningHubDB } = {},
): CourseImportRow[] {
  const db = opts.db ?? getDb()
  const limit = Math.min(Math.max(1, opts.limit ?? 20), 100)
  return db.select().from(courseImports).orderBy(desc(courseImports.createdAt)).limit(limit).all()
}

/**
 * Import a validated bundle course and record the run in one transaction (LMS-070 rule 6).
 *
 * `importCurriculum` is itself transactional; running it inside this outer transaction makes the
 * course write and the run record one unit, so a failure at any lesson leaves neither behind.
 * Returns the import report and the run row's id.
 */
export function importCourseBundle(
  course: LhcfCourse,
  run: Omit<CourseImportRecord, 'courseId' | 'courseSlug' | 'unitCount' | 'lessonCount'> & {
    unitCount: number
    lessonCount: number
  },
  opts: { db?: LearningHubDB } = {},
): { report: CurriculumImportReport; importId: number } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const report = importCurriculum({ workspaceId: null }, course, handle)
    const row = recordCourseImport(
      {
        ...run,
        courseId: report.courseId,
        courseSlug: course.slug,
      },
      { db: handle },
    )
    return { report, importId: row.id }
  }, opts.db ?? getDb())
}
