/**
 * Mark scheme persistence (spec LMS-150 to LMS-152). The rules live in `@learning-hub/core/grading`;
 * this file reads and writes `course_scales`, `rubrics` and `attempt_marks`. A scale is one per
 * course, a rubric is one per assessment, and a mark keeps both its raw and released value.
 */
import { and, count, eq, isNotNull } from 'drizzle-orm'
import {
  checkRubric,
  checkThreshold,
  checkScaleChange,
  convertToBand,
  describeScale,
  thresholdOptions,
  markRubric,
  releaseMark as releaseRule,
  validateScale,
  type Conversion,
  type CourseScale,
  type RubricPick,
  type ReleasedMark,
  type RubricCriterion,
  type RubricError,
  type ScaleError,
} from '@learning-hub/core/grading'
import { getDb, type LearningHubDB } from '../client'
import { assignments, attemptMarks, courseScales, rubrics, submissions } from '../schema'
import { courseOfSubmission } from './submissions'

/** A refusal, named plainly: the route maps the code to a status. */
export interface MarksFailure {
  code:
    | ScaleError
    | RubricError
    | 'marks_released'
    | 'no_scale'
    | 'not_found'
    | 'unmarked'
    | 'unknown_level'
    | 'half_not_allowed'
    | 'not_a_number'
    | 'not_a_boundary'
  detail?: string
  affected?: number
}

export interface ScaleView {
  courseId: number
  scale: CourseScale | null
  line: string | null
  releasedMarks: number
  canChange: boolean
  threshold: number | null
  thresholdOptions: number[]
}

function scaleFrom(row: typeof courseScales.$inferSelect): CourseScale {
  return {
    kind: row.kind as CourseScale['kind'],
    bands: (row.bands ?? []) as CourseScale['bands'],
    rounding: row.rounding as CourseScale['rounding'],
    halfMarks: Boolean(row.halfMarks),
  }
}

export function releasedMarkCount(courseId: number, db: LearningHubDB = getDb()): number {
  const rows = db
    .select({ n: count() })
    .from(attemptMarks)
    .innerJoin(submissions, eq(submissions.id, attemptMarks.submissionId))
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(and(eq(assignments.courseId, courseId), isNotNull(attemptMarks.releasedAt)))
    .all()
  return rows[0]?.n ?? 0
}

export function scaleView(courseId: number, db: LearningHubDB = getDb()): ScaleView {
  const row = db.select().from(courseScales).where(eq(courseScales.courseId, courseId)).all()[0]
  const released = releasedMarkCount(courseId, db)
  const scale = row ? scaleFrom(row) : null
  return {
    courseId,
    scale,
    line: scale ? describeScale(scale) : null,
    releasedMarks: released,
    canChange: released === 0,
    threshold: row?.passThreshold ?? null,
    thresholdOptions: thresholdOptions(scale),
  }
}

export function setScale(
  courseId: number,
  input: Partial<CourseScale> & { passThreshold?: number | null },
  actorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ScaleView } | ({ ok: false } & MarksFailure) {
  const checked = validateScale(input)
  if (!checked.ok) return { ok: false, code: checked.code, detail: checked.detail }
  const threshold = checkThreshold(input.passThreshold ?? null, checked.scale)
  if (!threshold.ok) {
    return { ok: false, code: 'not_a_boundary', detail: threshold.allowed.join(', ') }
  }
  const row = db.select().from(courseScales).where(eq(courseScales.courseId, courseId)).all()[0]
  if (row) {
    const change = checkScaleChange(scaleFrom(row), checked.scale, releasedMarkCount(courseId, db))
    if (!change.ok) return { ok: false, code: 'marks_released', affected: change.affected }
    db.update(courseScales)
      .set({
        kind: checked.scale.kind,
        bands: checked.scale.bands,
        rounding: checked.scale.rounding,
        halfMarks: checked.scale.halfMarks,
        passThreshold: threshold.threshold,
        setAt: now,
        setBy: actorId,
      })
      .where(eq(courseScales.courseId, courseId))
      .run()
  } else {
    db.insert(courseScales)
      .values({
        courseId,
        kind: checked.scale.kind,
        bands: checked.scale.bands,
        rounding: checked.scale.rounding,
        halfMarks: checked.scale.halfMarks,
        passThreshold: threshold.threshold,
        setAt: now,
        setBy: actorId,
      })
      .run()
  }
  return { ok: true, view: scaleView(courseId, db) }
}

export interface RubricView {
  assignmentId: number
  criteria: RubricCriterion[]
  totalPoints: number
  assessmentTotal: number
}

export function getRubric(assignmentId: number, db: LearningHubDB = getDb()): RubricView | null {
  const row = db.select().from(rubrics).where(eq(rubrics.assignmentId, assignmentId)).all()[0]
  if (!row) return null
  const assignment = db.select().from(assignments).where(eq(assignments.id, assignmentId)).all()[0]
  return {
    assignmentId,
    criteria: (row.criteria ?? []) as RubricCriterion[],
    totalPoints: row.totalPoints,
    assessmentTotal: assignment?.pointsMax ?? 0,
  }
}

export function setRubric(
  assignmentId: number,
  criteria: RubricCriterion[],
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; rubric: RubricView } | ({ ok: false } & MarksFailure) {
  const assignment = db.select().from(assignments).where(eq(assignments.id, assignmentId)).all()[0]
  if (!assignment) return { ok: false, code: 'not_found' }
  const checked = checkRubric(criteria, assignment.pointsMax ?? 0)
  if (!checked.ok)
    return { ok: false, code: checked.code as MarksFailure['code'], detail: checked.detail }
  const row = db.select().from(rubrics).where(eq(rubrics.assignmentId, assignmentId)).all()[0]
  if (row) {
    db.update(rubrics)
      .set({ criteria, totalPoints: checked.total })
      .where(eq(rubrics.assignmentId, assignmentId))
      .run()
  } else {
    db.insert(rubrics)
      .values({ assignmentId, criteria, totalPoints: checked.total, createdAt: now })
      .run()
  }
  return { ok: true, rubric: getRubric(assignmentId, db)! }
}

export interface MarkView {
  submissionId: number
  mark: ReleasedMark | null
  releasedAt: number | null
  conversion: Conversion | null
  rubric: RubricView | null
  scale: CourseScale | null
}

function courseOf(
  submissionId: number,
  db: LearningHubDB,
): { courseId: number; assignmentId: number; pointsMax: number | null } | null {
  const where = courseOfSubmission(submissionId, db)
  if (!where) return null
  // The submission resolves to its course and assignment; the points come from the assignment, which
  // is the only place they live.
  const row = db
    .select({ pointsMax: assignments.pointsMax })
    .from(assignments)
    .where(eq(assignments.id, where.assignmentId))
    .all()[0]
  return {
    courseId: where.courseId,
    assignmentId: where.assignmentId,
    pointsMax: row?.pointsMax ?? null,
  }
}

/**
 * Release one mark. Rounding happens here, once: the raw value is stored beside the released one.
 * A rubric, when the assessment has one, supplies the total and an unmarked criterion blocks it.
 */
export function releaseMark(
  submissionId: number,
  input: { raw?: number; picks?: RubricPick[]; passMark?: number },
  actorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: MarkView } | ({ ok: false } & MarksFailure) {
  const where = courseOf(submissionId, db)
  if (!where) return { ok: false, code: 'not_found' }
  const scaleRow = db
    .select()
    .from(courseScales)
    .where(eq(courseScales.courseId, where.courseId))
    .all()[0]
  if (!scaleRow) return { ok: false, code: 'no_scale' }
  const scale = scaleFrom(scaleRow)
  const rubric = getRubric(where.assignmentId, db)
  let raw = input.raw
  if (rubric && input.picks) {
    const marked = markRubric(rubric.criteria, input.picks)
    if (!marked.ok) return { ok: false, code: 'unknown_level', detail: marked.detail }
    if (marked.mark.missing.length > 0) {
      return { ok: false, code: 'unmarked', detail: marked.mark.missing.join(', ') }
    }
    raw = marked.mark.total
  }
  if (typeof raw !== 'number') return { ok: false, code: 'not_a_number' }
  const released = releaseRule(raw, {
    rounding: scale.rounding,
    halfMarks: scale.halfMarks,
    passMark: input.passMark,
  })
  if (!released.ok) return { ok: false, code: released.code }
  const existing = db
    .select()
    .from(attemptMarks)
    .where(eq(attemptMarks.submissionId, submissionId))
    .all()[0]
  if (existing) {
    db.update(attemptMarks)
      .set({
        rawValue: released.mark.raw,
        releasedValue: released.mark.released,
        releasedAt: now,
        releasedBy: actorId,
      })
      .where(eq(attemptMarks.submissionId, submissionId))
      .run()
  } else {
    db.insert(attemptMarks)
      .values({
        submissionId,
        rawValue: released.mark.raw,
        releasedValue: released.mark.released,
        releasedAt: now,
        releasedBy: actorId,
      })
      .run()
  }
  return { ok: true, view: markView(submissionId, db)! }
}

export function markView(submissionId: number, db: LearningHubDB = getDb()): MarkView | null {
  const where = courseOf(submissionId, db)
  if (!where) return null
  const row = db
    .select()
    .from(attemptMarks)
    .where(eq(attemptMarks.submissionId, submissionId))
    .all()[0]
  const scaleRow = db
    .select()
    .from(courseScales)
    .where(eq(courseScales.courseId, where.courseId))
    .all()[0]
  const scale = scaleRow ? scaleFrom(scaleRow) : null
  const rubric = getRubric(where.assignmentId, db)
  const mark: ReleasedMark | null = row
    ? {
        raw: row.rawValue,
        released: row.releasedValue,
        rounded: row.rawValue !== row.releasedValue,
        rule: scale?.rounding ?? 'half_up',
        crossedPass: false,
      }
    : null
  const conversion =
    row && scale ? convertToBand(row.releasedValue, where.pointsMax ?? 0, scale) : null
  return { submissionId, mark, releasedAt: row?.releasedAt ?? null, conversion, rubric, scale }
}
