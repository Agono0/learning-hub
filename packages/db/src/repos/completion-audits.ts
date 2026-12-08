/**
 * Completion audits (spec LMS-130, LMS-134 rule set, LMS-136). The pure rules live in
 * `@learning-hub/core/courses`; this file reads the stored lesson, stage and exam records, runs
 * the audit, and writes the audit row and its log row in one transaction, so an audit never exists
 * without its record. The audit changes no learner state.
 */
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm'
import {
  auditFingerprint,
  auditIsStale,
  runCompletionAudit,
  type AuditResult,
  type CompletionRule,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import {
  certificateAuditLog,
  completionAudits,
  courseCompletionRules,
  courseExamAttempts,
  courseProjectStages,
  courseProjectStageProgress,
  courses,
  enrollments,
  lessonProgress,
  lessons,
  units,
} from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { courseWorkspaceId } from './curriculum'
import { inCurriculumWorkspace } from './curriculum-scope'

export interface RuleInput {
  minLessonCompletion: number
  requireFinalExam: boolean
  examPassScore: number
  requireProjects: boolean
}

export interface AuditView {
  id: number
  courseId: number
  ranAt: number
  ranBy: string
  result: AuditResult
  /** True when the course or its rule changed after this run, so the result is not current. */
  stale: boolean
}

export interface AuditLogView {
  id: number
  at: number
  actorId: string
  actorRole: string
  action: string
  ruleVersion: number | null
  summary: Record<string, unknown>
}

export type AuditFailure =
  { code: 'unknown_course' } | { code: 'not_found' } | { code: 'bad_rule'; field: string }

/** A number that changes whenever the lesson list changes: ids, titles and order all feed it. */
export function contentVersionOf(rows: { id: number; title: string; order: number }[]): number {
  let h = 2166136261
  for (const r of [...rows].sort((a, b) => a.id - b.id)) {
    for (const ch of `${r.id}:${r.order}:${r.title};`) {
      h ^= ch.charCodeAt(0)
      h = Math.imul(h, 16777619)
    }
  }
  return (h >>> 0) & 0x7fffffff
}

function courseLessons(courseId: number, db: LearningHubDB) {
  return db
    .select({
      id: lessons.id,
      title: lessons.title,
      order: lessons.order,
    })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(
      and(
        eq(units.courseId, courseId),
        inCurriculumWorkspace(units.workspaceId, courseWorkspaceId(courseId, db)),
      ),
    )
    .orderBy(asc(lessons.id))
    .all()
}

export function getRule(courseId: number, db: LearningHubDB = getDb()): CompletionRule | null {
  const row = db
    .select()
    .from(courseCompletionRules)
    .where(eq(courseCompletionRules.courseId, courseId))
    .all()[0]
  if (!row) return null
  return {
    version: row.version,
    minLessonCompletion: row.minLessonCompletion,
    requireFinalExam: row.requireFinalExam,
    examPassScore: row.examPassScore,
    requireProjects: row.requireProjects,
  }
}

function fraction(v: number): boolean {
  return Number.isFinite(v) && v >= 0 && v <= 1
}

function writeLog(
  db: LearningHubDB,
  row: {
    at: number
    actorId: string
    actorRole: string
    action: string
    courseId: number
    ruleVersion: number | null
    summary: Record<string, unknown>
  },
) {
  db.insert(certificateAuditLog)
    .values({
      at: row.at,
      actorId: row.actorId,
      actorRole: row.actorRole,
      action: row.action,
      courseId: row.courseId,
      ruleVersion: row.ruleVersion,
      summaryJson: JSON.stringify(row.summary),
    })
    .run()
}

/** Sets the rule and bumps its version, so every earlier audit reads as out of date. */
export function setCompletionRule(
  courseId: number,
  input: RuleInput,
  actor: { id: string; role: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; rule: CompletionRule } | { ok: false; error: AuditFailure } {
  const course = db
    .select({ title: courses.title })
    .from(courses)
    .where(eq(courses.id, courseId))
    .all()[0]
  if (!course) {
    return { ok: false, error: { code: 'unknown_course' } }
  }
  if (!fraction(input.minLessonCompletion)) {
    return { ok: false, error: { code: 'bad_rule', field: 'minLessonCompletion' } }
  }
  if (!fraction(input.examPassScore)) {
    return { ok: false, error: { code: 'bad_rule', field: 'examPassScore' } }
  }
  const run = db.$client.transaction(() => {
    const before = getRule(courseId, db)
    const version = (before?.version ?? 0) + 1
    const values = {
      version,
      minLessonCompletion: input.minLessonCompletion,
      requireFinalExam: input.requireFinalExam,
      examPassScore: input.examPassScore,
      requireProjects: input.requireProjects,
      updatedAt: now,
      updatedBy: actor.id,
    }
    db.insert(courseCompletionRules)
      .values({ courseId, ...values })
      .onConflictDoUpdate({ target: courseCompletionRules.courseId, set: values })
      .run()
    writeLog(db, {
      at: now,
      actorId: actor.id,
      actorRole: actor.role,
      action: 'rule.set',
      courseId,
      ruleVersion: version,
      summary: { ...input },
    })
    // The rule decides who a course will call complete, and it belongs to the course rather than to
    // a workspace, so the chain row is keyed to the course. The whole rule is on both sides: a rule
    // is four numbers that only mean something together, and a version beside half of them is a
    // question nobody can answer later.
    appendAuditEvent(db, {
      scope: 'content',
      scopeKey: String(courseId),
      workspaceId: null,
      actor: actor.id,
      action: 'course.completion_rule.changed',
      target: String(courseId),
      targetTitle: course.title,
      oldValue: before,
      newValue: { version, ...input },
    })
    return version
  }).immediate
  const version = run()
  return { ok: true, rule: { version, ...input } }
}

function viewOf(
  row: typeof completionAudits.$inferSelect,
  current: { contentVersion: number; ruleVersion: number },
): AuditView {
  const result = JSON.parse(row.resultJson) as AuditResult
  return {
    id: row.id,
    courseId: row.courseId,
    ranAt: row.ranAt,
    ranBy: row.ranBy,
    result,
    stale: auditIsStale(result, current),
  }
}

function currentVersions(courseId: number, db: LearningHubDB) {
  return {
    contentVersion: contentVersionOf(courseLessons(courseId, db)),
    ruleVersion: getRule(courseId, db)?.version ?? 0,
  }
}

export function runAudit(
  courseId: number,
  actor: { id: string; role: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; audit: AuditView } | { ok: false; error: AuditFailure } {
  const course = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!course) return { ok: false, error: { code: 'unknown_course' } }
  const lessonRows = courseLessons(courseId, db)
  // The audit route is reachable by any learner, so the completed-lesson set is the runner's own.
  // Course-wide here would be one learner reading another learner's completions.
  const progress = lessonRows.length
    ? db
        .select()
        .from(lessonProgress)
        .where(
          and(
            eq(lessonProgress.userId, actor.id),
            inCurriculumWorkspace(lessonProgress.workspaceId, courseWorkspaceId(courseId, db)),
            inArray(
              lessonProgress.lessonId,
              lessonRows.map((l) => l.id),
            ),
          ),
        )
        .all()
    : []
  const doneIds = new Set(progress.filter((p) => p.status === 'completed').map((p) => p.lessonId))
  const stages = db
    .select()
    .from(courseProjectStages)
    .where(
      and(
        eq(courseProjectStages.courseId, courseId),
        inCurriculumWorkspace(courseProjectStages.workspaceId, courseWorkspaceId(courseId, db)),
      ),
    )
    .all()
  // The ticks are the runner's own row (#7072). The stage row's `completed_at` is the legacy column,
  // one value for every learner in the workspace, so counting it would let one learner's ticks
  // satisfy this learner's audit - the same reason the lessons above are read through lesson_progress.
  const stageTicks = new Map(
    (stages.length
      ? db
          .select()
          .from(courseProjectStageProgress)
          .where(
            and(
              inArray(
                courseProjectStageProgress.stageId,
                stages.map((s) => s.id),
              ),
              eq(courseProjectStageProgress.learnerId, actor.id),
            ),
          )
          .all()
      : []
    ).map((row) => [row.stageId, row]),
  )
  // Scoped to the runner, like the completed lessons above: the audit is a statement about one
  // learner, and course-wide attempts beside actor-scoped progress would let one learner's pass
  // satisfy the exam item on another learner's audit. A row with no learner was written before the
  // column existed and belongs to nobody, so it cannot be this learner's; `bestExamScore` leaves
  // those out of eligibility for the same reason, and the certificate stays the authority on them.
  const attempts = db
    .select()
    .from(courseExamAttempts)
    // A deleted attempt is gone for the learner (LMS-228), so the audit must not count it.
    .where(
      and(
        eq(courseExamAttempts.courseId, courseId),
        eq(courseExamAttempts.learnerId, actor.id),
        isNull(courseExamAttempts.deletedAt),
        inCurriculumWorkspace(courseExamAttempts.workspaceId, courseWorkspaceId(courseId, db)),
      ),
    )
    .all()
  const enrolled = db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.state, 'active')))
    .all().length
  const rule = getRule(courseId, db)
  const contentVersion = contentVersionOf(lessonRows)
  const result = runCompletionAudit(
    rule,
    {
      lessons: lessonRows.map((l) => ({ id: `lesson:${l.id}`, completed: doneIds.has(l.id) })),
      stages: stages.map((s) => ({
        id: `stage:${s.id}`,
        completed: (stageTicks.get(s.id)?.completedAt ?? null) !== null,
      })),
      examAttempts: attempts.map((a) => ({ id: `attempt:${a.id}`, score: a.score })),
      hasFinalExam: Boolean((course.spec as { finalExam?: unknown } | null)?.finalExam),
    },
    { enrolledLearners: enrolled, now, contentVersion },
  )
  const write = db.$client.transaction(() => {
    const row = db
      .insert(completionAudits)
      .values({
        courseId,
        ruleVersion: rule?.version ?? null,
        contentVersion,
        ranAt: now,
        ranBy: actor.id,
        fingerprint: auditFingerprint(result),
        resultJson: JSON.stringify(result),
      })
      .returning()
      .all()[0]!
    writeLog(db, {
      at: now,
      actorId: actor.id,
      actorRole: actor.role,
      action: 'audit.ran',
      courseId,
      ruleVersion: rule?.version ?? null,
      summary: {
        auditId: row.id,
        status: result.status,
        complete: result.status === 'done' ? result.complete : null,
        unmet: result.status === 'done' ? result.items.filter((i) => !i.met).map((i) => i.key) : [],
      },
    })
    return row
  }).immediate
  const row = write()
  return { ok: true, audit: viewOf(row, currentVersions(courseId, db)) }
}

export function latestAudit(courseId: number, db: LearningHubDB = getDb()): AuditView | null {
  const row = db
    .select()
    .from(completionAudits)
    .where(eq(completionAudits.courseId, courseId))
    .orderBy(desc(completionAudits.ranAt), desc(completionAudits.id))
    .limit(1)
    .all()[0]
  return row ? viewOf(row, currentVersions(courseId, db)) : null
}

export function getAudit(
  courseId: number,
  auditId: number,
  db: LearningHubDB = getDb(),
): AuditView | null {
  const row = db
    .select()
    .from(completionAudits)
    .where(and(eq(completionAudits.id, auditId), eq(completionAudits.courseId, courseId)))
    .all()[0]
  return row ? viewOf(row, currentVersions(courseId, db)) : null
}

export function listAuditLog(
  courseId: number,
  limit = 50,
  db: LearningHubDB = getDb(),
): AuditLogView[] {
  return db
    .select()
    .from(certificateAuditLog)
    .where(eq(certificateAuditLog.courseId, courseId))
    .orderBy(desc(certificateAuditLog.at), desc(certificateAuditLog.id))
    .limit(limit)
    .all()
    .map((r) => ({
      id: r.id,
      at: r.at,
      actorId: r.actorId,
      actorRole: r.actorRole,
      action: r.action,
      ruleVersion: r.ruleVersion,
      summary: JSON.parse(r.summaryJson) as Record<string, unknown>,
    }))
}
