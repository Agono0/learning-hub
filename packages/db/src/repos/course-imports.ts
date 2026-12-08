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
import { desc, eq, isNull, or } from 'drizzle-orm'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import { getDb, type LearningHubDB } from '../client'
import { requireContentScope, type ContentScope } from './content-scope'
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
  /** The workspace the import ran in; null is the install's own (MIG-002, #2421). */
  workspaceId?: string | null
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
      workspaceId: input.workspaceId ?? null,
    })
    .returning()
    .all()
  return row!
}

/**
 * The import log one reader may see: one workspace's runs, newest first.
 *
 * `install` is the install owner's extra reach. A run written before the workspace column was
 * populated carries null, and a null workspace is the install's own content, so those rows are the
 * owner's to read and nobody else's. A member reads their own workspace and nothing beside it.
 */
export interface ImportLogScope extends ContentScope {
  readonly install: boolean
}

/** Recent import runs, newest first, for the authoring screen's history line. */
export function listCourseImports(
  scope: ImportLogScope,
  opts: { limit?: number; db?: LearningHubDB } = {},
): CourseImportRow[] {
  const workspaceId = requireContentScope(scope, 'listCourseImports')
  // A member always has a seat, so a null workspace on a non-install read has nothing to show and
  // must not fall through to the install's own rows.
  if (workspaceId === null && !scope.install) return []
  const db = opts.db ?? getDb()
  const limit = Math.min(Math.max(1, opts.limit ?? 20), 100)
  const own =
    workspaceId === null
      ? isNull(courseImports.workspaceId)
      : eq(courseImports.workspaceId, workspaceId)
  const where = scope.install ? or(own, isNull(courseImports.workspaceId)) : own
  return db
    .select()
    .from(courseImports)
    .where(where)
    .orderBy(desc(courseImports.createdAt))
    .limit(limit)
    .all()
}

/**
 * Import a validated bundle course and record the run in one transaction (LMS-070 rule 6).
 *
 * `importCurriculum` is itself transactional; running it inside this outer transaction makes the
 * course write and the run record one unit, so a failure at any lesson leaves neither behind.
 * Returns the import report and the run row's id.
 */
export function importCourseBundle(
  scope: ContentScope,
  course: LhcfCourse,
  run: Omit<
    CourseImportRecord,
    'courseId' | 'courseSlug' | 'unitCount' | 'lessonCount' | 'workspaceId'
  > & {
    unitCount: number
    lessonCount: number
  },
  opts: { db?: LearningHubDB } = {},
): { report: CurriculumImportReport; importId: number } {
  const workspaceId = requireContentScope(scope, 'importCourseBundle')
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    // The course and its run record land in the same workspace. It used to be the install's
    // whatever the caller's scope was, so a member's bundle became content every workspace could
    // see, and the run row named no workspace at all.
    const report = importCurriculum({ workspaceId }, course, handle)
    const row = recordCourseImport(
      {
        ...run,
        workspaceId,
        courseId: report.courseId,
        courseSlug: course.slug,
      },
      { db: handle },
    )
    return { report, importId: row.id }
  }, opts.db ?? getDb())
}
