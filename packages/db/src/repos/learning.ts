/**
 * Learning repository — everything a learner does inside a course: the
 * catalog, the course overview, the lesson player, practice bookkeeping,
 * project checklists, the final exam and the certificate.
 *
 * Decisions (locking, next lesson, eligibility) are pure functions from
 * @learning-hub/core/curriculum; this module only gathers facts and persists.
 */
import { and, desc, eq, inArray, isNull } from 'drizzle-orm'
import {
  certificateCode,
  certificateEligibility,
  courseProgress,
  isLessonLocked,
  lockedSkills,
  nextLessonId,
  type LessonFacts,
  type LessonStatus,
  type LhcfCourse,
} from '@learning-hub/core/curriculum'
import {
  decidePassed,
  expiryFrom,
  teachingLine,
  validateAttempt,
  type AttemptError,
  type TeachingLine,
} from '@learning-hub/core/courses'
import { masteryForLearner } from './mastery-scope'
import { effectivePassMark } from './pass-marks'
import { appendAuditEvent } from './workspace-audit-trail'
import type { Exercise } from '@learning-hub/core/practice'
import { getDb, type LearningHubDB } from '../client'
import {
  cards,
  certificates,
  courseCertificateValidity,
  courseExamAttempts,
  courseProjectStages,
  courseProjectStageProgress,
  courses,
  lessonProgress,
  lessons,
  skillEdges,
  tracks,
  units,
} from '../schema'
import { withTransaction, type Transaction } from '../transaction'
import { listTeachingRoster, unstaffedCourseIds } from './course-teachers'
import { requireContentScope, type ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'

const now = () => new Date().toISOString()

// ─── facts gathering ────────────────────────────────────────────────────────

interface LessonRow {
  id: number
  unitId: number
  slug: string | null
  title: string
  type: string
  objective: string | null
  estMinutes: number | null
  order: number
  skillIds: number[]
  status: LessonStatus
}

/** All lessons of a course in study order, with their status and skill ids. */
function courseLessons(
  db: LearningHubDB,
  courseId: number,
  learner: string,
  workspaceId: string | null,
): { units: (typeof units.$inferSelect)[]; lessons: LessonRow[] } {
  const courseUnits = db
    .select()
    .from(units)
    .where(and(eq(units.courseId, courseId), inCurriculumWorkspace(units.workspaceId, workspaceId)))
    .orderBy(units.order)
    .all()
  if (!courseUnits.length) return { units: courseUnits, lessons: [] }
  const rows = db
    .select()
    .from(lessons)
    .where(
      and(
        inArray(
          lessons.unitId,
          courseUnits.map((u) => u.id),
        ),
        inCurriculumWorkspace(lessons.workspaceId, workspaceId),
      ),
    )
    .all()
  const progress = rows.length
    ? db
        .select()
        .from(lessonProgress)
        .where(
          and(
            eq(lessonProgress.userId, learner),
            inArray(
              lessonProgress.lessonId,
              rows.map((l) => l.id),
            ),
            inCurriculumWorkspace(lessonProgress.workspaceId, workspaceId),
          ),
        )
        .all()
    : []
  const statusOf = new Map(progress.map((p) => [p.lessonId, p.status]))
  const unitOrder = new Map(courseUnits.map((u) => [u.id, u.order]))
  const ordered = rows
    .map((l) => ({
      id: l.id,
      unitId: l.unitId,
      slug: l.slug,
      title: l.title,
      type: l.type,
      objective: l.objective,
      estMinutes: l.estMinutes,
      order: l.order,
      // skill ids: the lesson's primary skill plus none else stored as rows (LHCF skills live in content)
      skillIds: l.skillId !== null ? [l.skillId] : [],
      // The learner's own row decides their status. `lessons.completedAt` is a single per-lesson
      // column that another learner's completion sets, so it cannot answer "did THIS learner finish".
      status: (statusOf.get(l.id) ?? 'not_started') as LessonStatus,
    }))
    .sort((a, b) => unitOrder.get(a.unitId)! - unitOrder.get(b.unitId)! || a.order - b.order)
  return { units: courseUnits, lessons: ordered }
}

/**
 * Locked skill ids given this learner's mastery (whole skill graph, #7072).
 *
 * The mastery read is the learner's own rows: the workspace's rows for a skill are one per person
 * once anyone has graded it, and a Map over all of them keeps whichever row came last, which is an
 * arbitrary person's competence deciding what this person may open.
 */
function currentLockedSkills(
  db: LearningHubDB,
  workspaceId: string | null,
  learner: string,
): Set<number> {
  const prereqs = new Map<number, number[]>()
  for (const e of db
    .select()
    .from(skillEdges)
    .where(inCurriculumWorkspace(skillEdges.workspaceId, workspaceId))
    .all()) {
    prereqs.set(e.toSkillId, [...(prereqs.get(e.toSkillId) ?? []), e.fromSkillId])
  }
  const pKnown = new Map(
    [...masteryForLearner(db, workspaceId, learner)].map(([skillId, row]) => [skillId, row.pKnown]),
  )
  return lockedSkills(prereqs, pKnown)
}

/**
 * The course's project stages with this learner's ticks on them (#7072).
 *
 * The stage rows are the course's: they come back workspace-scoped and in order, with the checklist
 * the course file put there. The ticks are the learner's own row in `course_project_stage_progress`,
 * so a stage with no row for this learner reads unticked rather than carrying whoever ticked last.
 * `completedAt` on the stage row is the legacy column and is not read here; it has no writer since
 * this change and its old value belongs to nobody in particular.
 */
function stageStats(
  db: LearningHubDB,
  courseId: number,
  workspaceId: string | null,
  learner: string,
) {
  const stages = db
    .select()
    .from(courseProjectStages)
    .where(
      and(
        eq(courseProjectStages.courseId, courseId),
        inCurriculumWorkspace(courseProjectStages.workspaceId, workspaceId),
      ),
    )
    .orderBy(courseProjectStages.order)
    .all()
  const mine = new Map(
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
              eq(courseProjectStageProgress.learnerId, learner),
            ),
          )
          .all()
      : []
    ).map((row) => [row.stageId, row]),
  )
  const withTicks = stages.map((stage) => {
    const own = mine.get(stage.id)
    return { ...stage, checked: own?.checked ?? [], completedAt: own?.completedAt ?? null }
  })
  return {
    stages: withTicks,
    total: withTicks.length,
    completed: withTicks.filter((s) => s.completedAt).length,
  }
}

/**
 * The learner's own best score, and the score the certificate is decided on. Without the learner
 * filter one learner's best answer decided another learner's certificate, and their attempts used up
 * another learner's retake limit.
 *
 * A row with no learner is one written before the column existed. It is excluded here rather than
 * kept visible: it cannot be attributed to anyone, so letting it count would make a learner who never
 * sat the exam eligible on a pre-column pass. The history reads still show those rows, because there
 * they are the record of a learner rather than a score someone can claim.
 */
function bestExamScore(
  db: LearningHubDB,
  courseId: number,
  learner: string | null,
  workspaceId: string | null,
): number | null {
  const where = [
    eq(courseExamAttempts.courseId, courseId),
    isNull(courseExamAttempts.deletedAt),
    inCurriculumWorkspace(courseExamAttempts.workspaceId, workspaceId),
  ]
  if (learner) where.push(eq(courseExamAttempts.learnerId, learner))
  const best = db
    .select({ score: courseExamAttempts.score })
    .from(courseExamAttempts)
    .where(and(...where))
    .orderBy(desc(courseExamAttempts.score))
    .limit(1)
    .get()
  return best?.score ?? null
}

// ─── catalog ────────────────────────────────────────────────────────────────

/** One course card on the catalog. */
export interface CatalogCourse {
  id: number
  slug: string | null
  title: string
  subtitle: string | null
  emoji: string | null
  level: string | null
  /** The language the course is written in; null reads as "not stated" (LMS-184). */
  language: string | null
  estHours: number | null
  track: { id: number; title: string; emoji: string | null }
  progress: { completed: number; total: number; fraction: number }
  nextLesson: { id: number; title: string } | null
  certified: boolean
  /** Imported from LHCF (has theory, exercises, export). */
  lhcf: boolean
  updatedAt: string | null
  /** No teacher is left (LMS-205): listed, readable, closed to new enrolments. */
  unstaffed: boolean
}

/** Every course with progress — the catalog / "continue learning" rail. */
export function listCourses(
  scope: ContentScope,
  learner: string,
  database?: LearningHubDB,
): CatalogCourse[] {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'listCourses')
  const locked = currentLockedSkills(db, workspaceId, learner)
  const certified = new Set(
    db
      .select({ courseId: certificates.courseId })
      .from(certificates)
      .where(
        and(
          eq(certificates.userId, learner),
          inCurriculumWorkspace(certificates.workspaceId, workspaceId),
        ),
      )
      .all()
      .map((c) => c.courseId),
  )
  const unstaffed = unstaffedCourseIds(db)
  const rows = db
    .select({ course: courses, track: tracks })
    .from(courses)
    .innerJoin(tracks, eq(courses.trackId, tracks.id))
    .where(inCurriculumWorkspace(courses.workspaceId, workspaceId))
    .all()
  return rows.map(({ course, track }) => {
    const { lessons: ls } = courseLessons(db, course.id, learner, workspaceId)
    const nextId = nextLessonId(ls as LessonFacts[], locked)
    const next = ls.find((l) => l.id === nextId)
    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      subtitle: course.subtitle,
      emoji: course.emoji,
      level: course.level,
      language: course.language,
      estHours: course.estHours,
      track: { id: track.id, title: track.title, emoji: track.emoji },
      progress: courseProgress(ls),
      nextLesson: next ? { id: next.id, title: next.title } : null,
      certified: certified.has(course.id),
      lhcf: course.spec !== null,
      updatedAt: course.updatedAt ?? course.createdAt,
      unstaffed: unstaffed.has(course.id),
    }
  })
}

// ─── course overview ────────────────────────────────────────────────────────

export interface CourseOverview {
  course: CatalogCourse & {
    description: string | null
    outcomes: string[]
    prerequisites: string[]
    audience: string | null
    tags: string[]
    language: string | null
  }
  modules: {
    id: number
    slug: string | null
    title: string
    description: string | null
    lessons: {
      id: number
      title: string
      type: string
      objective: string | null
      estMinutes: number | null
      status: LessonStatus
      locked: boolean
      exercises: number
    }[]
  }[]
  projects: {
    slug: string
    title: string
    stages: (typeof courseProjectStages.$inferSelect)[]
  }[]
  exam: {
    questions: number
    /** The mark in force (0..1), or null when neither the course nor an override states one. */
    passScore: number | null
    minutes: number | null
    bestScore: number | null
    attempts: number
  } | null
  certificate: {
    eligible: boolean
    missing: string[]
    issued: typeof certificates.$inferSelect | null
  }
  /** Who teaches it now, who left, and whether anybody is left (LMS-205). */
  teaching: TeachingLine
}

/** Everything the course page shows. Null when the course does not exist. */
export function getCourseOverview(
  scope: ContentScope,
  courseId: number,
  learner: string,
  database?: LearningHubDB,
): CourseOverview | null {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'getCourseOverview')
  const base = listCourses(scope, learner, db).find((c) => c.id === courseId)
  if (!base) return null
  const row = db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
    .get()!
  const spec = row.spec as LhcfCourse | null
  const locked = currentLockedSkills(db, workspaceId, learner)
  const { units: courseUnits, lessons: ls } = courseLessons(db, courseId, learner, workspaceId)
  const exerciseCount = new Map(
    db
      .select({ id: lessons.id, content: lessons.content })
      .from(lessons)
      .where(
        and(
          inArray(lessons.id, ls.length ? ls.map((l) => l.id) : [-1]),
          inCurriculumWorkspace(lessons.workspaceId, workspaceId),
        ),
      )
      .all()
      .map((l) => [l.id, l.content?.cardIds?.length ?? 0]),
  )
  const {
    stages,
    total: stagesTotal,
    completed: stagesCompleted,
  } = stageStats(db, courseId, workspaceId, learner)
  const projects = [...new Set(stages.map((s) => s.projectSlug))].map((slug) => ({
    slug,
    title: stages.find((s) => s.projectSlug === slug)!.projectTitle,
    stages: stages.filter((s) => s.projectSlug === slug),
  }))
  // Counted for this learner only. A row with no learner was written before the column existed and
  // belongs to nobody, so it is not one of this learner's attempts and does not appear in their count.
  const attempts = db
    .select({ id: courseExamAttempts.id })
    .from(courseExamAttempts)
    .where(
      and(
        eq(courseExamAttempts.courseId, courseId),
        isNull(courseExamAttempts.deletedAt),
        eq(courseExamAttempts.learnerId, learner),
        inCurriculumWorkspace(courseExamAttempts.workspaceId, workspaceId),
      ),
    )
    .all().length
  const best = bestExamScore(db, courseId, learner, workspaceId)
  // Scoped by learner: a course can hold one certificate per learner, so a lookup by course alone
  // would hand the first learner's certificate to the second (22.9 REL-1003).
  const issued =
    db
      .select()
      .from(certificates)
      .where(
        and(
          eq(certificates.courseId, courseId),
          eq(certificates.userId, learner),
          inCurriculumWorkspace(certificates.workspaceId, workspaceId),
        ),
      )
      .get() ?? null
  const rules = spec?.certificate ?? {
    minLessonCompletion: 1,
    requireFinalExam: true,
    requireProjects: true,
  }
  const eligibility = certificateEligibility({
    rules,
    progress: courseProgress(ls),
    hasFinalExam: Boolean(spec?.finalExam),
    bestExamScore: bestExamScore(db, courseId, learner, workspaceId),
    examPassScore: effectivePassMark(courseId, spec?.finalExam?.passScore ?? null, db),
    stagesTotal,
    stagesCompleted,
  })

  return {
    course: {
      ...base,
      description: row.description,
      outcomes: spec?.outcomes ?? [],
      prerequisites: spec?.prerequisites ?? [],
      audience: spec?.audience ?? null,
      tags: spec?.tags ?? [],
      language: row.language,
    },
    modules: courseUnits.map((u) => ({
      id: u.id,
      slug: u.slug,
      title: u.title,
      description: u.description,
      lessons: ls
        .filter((l) => l.unitId === u.id)
        .map((l) => ({
          id: l.id,
          title: l.title,
          type: l.type,
          objective: l.objective,
          estMinutes: l.estMinutes,
          status: l.status,
          locked: isLessonLocked(l as LessonFacts, locked),
          exercises: exerciseCount.get(l.id) ?? 0,
        })),
    })),
    projects,
    exam: spec?.finalExam
      ? {
          questions: spec.finalExam.exercises.length,
          passScore: effectivePassMark(courseId, spec.finalExam.passScore ?? null, db),
          minutes: spec.finalExam.minutes ?? null,
          bestScore: best,
          attempts,
        }
      : null,
    certificate: { ...eligibility, issued },
    teaching: teachingLine(listTeachingRoster(courseId, db)),
  }
}

// ─── lesson player ──────────────────────────────────────────────────────────

export interface LessonView {
  lesson: typeof lessons.$inferSelect
  /** `language` is the declared course language; null stays null, never inferred (LMS-186). */
  course: { id: number; title: string; emoji: string | null; language: string | null }
  module: { id: number; title: string }
  status: LessonStatus
  locked: boolean
  /** Where this lesson sits in the course, 1-based, so the page can say "lesson 3 of 12". */
  position: { index: number; total: number }
  /** The lesson's exercise cards, in lesson order (content + id). */
  exercises: { cardId: number; exercise: Exercise; due: string; reps: number }[]
  progress: typeof lessonProgress.$inferSelect | null
  prevLessonId: number | null
  nextLessonId: number | null
  /** Titles of the neighbouring lessons, so the next step can name what comes next. */
  neighbours: {
    prev: { id: number; title: string } | null
    next: { id: number; title: string } | null
  }
  /** Lessons of this course completed by this learner, out of all lessons in the course. */
  courseProgress: { completed: number; total: number }
  /** Every lesson of the course in study order, with this learner's status; `current` marks this one. */
  track: { id: number; title: string; status: LessonStatus; current: boolean }[]
  /** The course's final exam, or null when the course has none. Entry is never gated on lessons here. */
  exam: {
    questions: number
    /** The mark in force (0..1), or null when neither the course nor an override states one. */
    passScore: number | null
    minutes: number | null
    attempts: number
    bestScore: number | null
  } | null
}

/** Everything the lesson player needs. Null when the lesson does not exist. */
export function getLessonView(
  scope: ContentScope,
  lessonId: number,
  learner: string,
  database?: LearningHubDB,
): LessonView | null {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'getLessonView')
  const lesson = db
    .select()
    .from(lessons)
    .where(and(eq(lessons.id, lessonId), inCurriculumWorkspace(lessons.workspaceId, workspaceId)))
    .get()
  if (!lesson) return null
  const unit = db
    .select()
    .from(units)
    .where(and(eq(units.id, lesson.unitId), inCurriculumWorkspace(units.workspaceId, workspaceId)))
    .get()!
  const course = db
    .select()
    .from(courses)
    .where(
      and(eq(courses.id, unit.courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)),
    )
    .get()!
  const { lessons: ls } = courseLessons(db, course.id, learner, workspaceId)
  const index = ls.findIndex((l) => l.id === lessonId)
  const cardIds = lesson.content?.cardIds ?? []
  const cardRows = cardIds.length
    ? db.select().from(cards).where(inArray(cards.id, cardIds)).all()
    : []
  const byId = new Map(cardRows.map((c) => [c.id, c]))
  const facts = ls[index]!
  return {
    lesson,
    course: {
      id: course.id,
      title: course.title,
      emoji: course.emoji,
      language: course.language ?? null,
    },
    module: { id: unit.id, title: unit.title },
    position: { index: index + 1, total: ls.length },
    status: facts.status,
    locked: isLessonLocked(facts as LessonFacts, currentLockedSkills(db, workspaceId, learner)),
    exercises: cardIds
      .map((id) => byId.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c?.content.exercise) && !c!.suspended)
      .map((c) => ({ cardId: c.id, exercise: c.content.exercise!, due: c.due, reps: c.reps })),
    progress:
      db
        .select()
        .from(lessonProgress)
        .where(
          and(
            eq(lessonProgress.userId, learner),
            eq(lessonProgress.lessonId, lessonId),
            inCurriculumWorkspace(lessonProgress.workspaceId, workspaceId),
          ),
        )
        .get() ?? null,
    prevLessonId: ls[index - 1]?.id ?? null,
    nextLessonId: ls[index + 1]?.id ?? null,
    neighbours: {
      prev: ls[index - 1] ? { id: ls[index - 1]!.id, title: ls[index - 1]!.title } : null,
      next: ls[index + 1] ? { id: ls[index + 1]!.id, title: ls[index + 1]!.title } : null,
    },
    courseProgress: courseProgress(ls),
    track: ls.map((l, i) => ({
      id: l.id,
      title: l.title,
      status: l.status,
      current: i === index,
    })),
    exam: lessonExamSummary(db, course.id, learner, course.spec as LhcfCourse | null, workspaceId),
  }
}

/**
 * The course's final exam as the lesson page needs it. Same figures getCourseOverview reads, but
 * without its course listing, so the lesson payload stays one course read.
 */
function lessonExamSummary(
  db: LearningHubDB,
  courseId: number,
  learner: string,
  spec: LhcfCourse | null,
  workspaceId: string | null,
): LessonView['exam'] {
  const finalExam = spec?.finalExam
  if (!finalExam) return null
  // Scoped to the learner reading the page, the same figures the certificate is decided on: an
  // attempt belongs to whoever sat it, so another learner's best score and attempt count must not
  // appear here. A deleted attempt is gone for the learner (LMS-228), so it is not counted either.
  const attempts = db
    .select({ id: courseExamAttempts.id })
    .from(courseExamAttempts)
    .where(
      and(
        eq(courseExamAttempts.courseId, courseId),
        eq(courseExamAttempts.learnerId, learner),
        isNull(courseExamAttempts.deletedAt),
        inCurriculumWorkspace(courseExamAttempts.workspaceId, workspaceId),
      ),
    )
    .all().length
  const best = bestExamScore(db, courseId, learner, workspaceId)
  return {
    questions: finalExam.exercises.length,
    passScore: effectivePassMark(courseId, finalExam.passScore ?? null, db),
    minutes: finalExam.minutes ?? null,
    attempts,
    bestScore: best,
  }
}

// ─── progress events ────────────────────────────────────────────────────────

/**
 * Mark a lesson as started (idempotent). No study time is recorded: a lesson view is a completion
 * event, not a recording of the session (LMS-206 rule 1). `lesson_progress.time_spent_sec` stays in
 * the schema so no stored row is lost, and nothing writes it any more.
 */
export function startLesson(
  scope: ContentScope,
  lessonId: number,
  learner: string,
  database?: LearningHubDB,
): void {
  const workspaceId = requireContentScope(scope, 'startLesson')
  withTransaction((tx) => {
    const stamp = now()
    const existing = tx
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, learner),
          eq(lessonProgress.lessonId, lessonId),
          inCurriculumWorkspace(lessonProgress.workspaceId, workspaceId),
        ),
      )
      .get()
    if (existing) {
      tx.update(lessonProgress)
        .set({ updatedAt: stamp })
        .where(eq(lessonProgress.id, existing.id))
        .run()
    } else {
      tx.insert(lessonProgress)
        .values({ workspaceId, lessonId, userId: learner, startedAt: stamp, updatedAt: stamp })
        .run()
    }
  }, database)
}

/**
 * Store a learner's reflection answers without completing the lesson.
 *
 * The answers used to reach the server only from the completion mutation, so a learner who typed a
 * reflection and pressed "Next lesson" lost it: the textarea had no save of its own and the only write
 * path was a button three sections further down. This is that write path, on blur, and it leaves the
 * lesson's status exactly as it found it - answering a reflection is not completing a lesson.
 */
export function saveLessonReflections(
  scope: ContentScope,
  lessonId: number,
  learner: string,
  reflections: string[],
  database?: LearningHubDB,
): void {
  const workspaceId = requireContentScope(scope, 'saveLessonReflections')
  withTransaction((tx) => {
    const stamp = now()
    const existing = tx
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, learner),
          eq(lessonProgress.lessonId, lessonId),
          inCurriculumWorkspace(lessonProgress.workspaceId, workspaceId),
        ),
      )
      .get()
    if (existing) {
      tx.update(lessonProgress)
        .set({ reflections, updatedAt: stamp })
        .where(eq(lessonProgress.id, existing.id))
        .run()
      return
    }
    tx.insert(lessonProgress)
      .values({
        workspaceId,
        lessonId,
        userId: learner,
        startedAt: stamp,
        updatedAt: stamp,
        reflections,
      })
      .run()
  }, database)
}

/**
 * Complete a lesson (keeps `lessons.completedAt` in sync for older readers).
 * Returns true only the FIRST time — callers award XP exactly once.
 */
export function completeLesson(
  scope: ContentScope,
  lessonId: number,
  learner: string,
  opts: { reflections?: string[] } = {},
  database?: LearningHubDB,
): boolean {
  const workspaceId = requireContentScope(scope, 'completeLesson')
  return withTransaction((tx) => {
    const stamp = now()
    const lesson = tx
      .select()
      .from(lessons)
      .where(and(eq(lessons.id, lessonId), inCurriculumWorkspace(lessons.workspaceId, workspaceId)))
      .get()
    if (!lesson) return false
    const firstTime = !lesson.completedAt
    const existing = tx
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, learner),
          eq(lessonProgress.lessonId, lessonId),
          inCurriculumWorkspace(lessonProgress.workspaceId, workspaceId),
        ),
      )
      .get()
    const values = {
      status: 'completed' as const,
      completedAt: existing?.completedAt ?? stamp,
      reflections: opts.reflections ?? existing?.reflections ?? null,
      updatedAt: stamp,
    }
    if (existing)
      tx.update(lessonProgress).set(values).where(eq(lessonProgress.id, existing.id)).run()
    else
      tx.insert(lessonProgress)
        .values({ ...values, workspaceId, lessonId, userId: learner, startedAt: stamp })
        .run()
    if (firstTime)
      tx.update(lessons)
        .set({ completedAt: stamp })
        .where(
          and(eq(lessons.id, lessonId), inCurriculumWorkspace(lessons.workspaceId, workspaceId)),
        )
        .run()
    return firstTime
  }, database)
}

/** Re-open a completed lesson (status back to in progress). */
export function reopenLesson(
  scope: ContentScope,
  lessonId: number,
  learner: string,
  database?: LearningHubDB,
): void {
  const workspaceId = requireContentScope(scope, 'reopenLesson')
  withTransaction((tx) => {
    tx.update(lessonProgress)
      .set({ status: 'in_progress', completedAt: null, updatedAt: now() })
      .where(
        and(
          eq(lessonProgress.userId, learner),
          eq(lessonProgress.lessonId, lessonId),
          inCurriculumWorkspace(lessonProgress.workspaceId, workspaceId),
        ),
      )
      .run()
    tx.update(lessons)
      .set({ completedAt: null })
      .where(and(eq(lessons.id, lessonId), inCurriculumWorkspace(lessons.workspaceId, workspaceId)))
      .run()
  }, database)
}

/** The lesson an LHCF exercise card belongs to (via its source key), or null. */
export function lessonIdForCard(
  scope: ContentScope,
  cardId: number,
  database?: LearningHubDB,
): number | null {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'lessonIdForCard')
  const card = db
    .select({ sourceKey: cards.sourceKey })
    .from(cards)
    .where(eq(cards.id, cardId))
    .get()
  const m = card?.sourceKey ? /^lhcf:([^/]+)\/([^/]+)\//.exec(card.sourceKey) : null
  if (!m) return null
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.slug, m[1]!), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
    .get()
  if (!course) return null
  const row = db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(
      and(
        eq(units.courseId, course.id),
        eq(lessons.slug, m[2]!),
        inCurriculumWorkspace(lessons.workspaceId, workspaceId),
        inCurriculumWorkspace(units.workspaceId, workspaceId),
      ),
    )
    .get()
  return row?.id ?? null
}

/**
 * The course a card belongs to, or null when it belongs to none.
 *
 * A lesson card carries an `lhcf:<courseSlug>/<lessonSlug>/...` source key, which is the precise
 * path: the course is the one whose slug matches. A card in a course's own deck resolves through
 * `courses.deck_id` instead, because it is that course's content even before a lesson claims it.
 * A card that belongs to neither is a plain deck card and answers null.
 */
export function courseIdForCard(
  scope: ContentScope,
  cardId: number,
  database?: LearningHubDB,
): number | null {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'courseIdForCard')
  const card = db
    .select({ deckId: cards.deckId, sourceKey: cards.sourceKey })
    .from(cards)
    .where(eq(cards.id, cardId))
    .get()
  if (!card) return null
  const m = card.sourceKey ? /^lhcf:([^/]+)\//.exec(card.sourceKey) : null
  if (m) {
    const course = db
      .select({ id: courses.id })
      .from(courses)
      .where(and(eq(courses.slug, m[1]!), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
      .get()
    if (course) return course.id
  }
  if (card.deckId == null) return null
  const byDeck = db
    .select({ id: courses.id })
    .from(courses)
    .where(
      and(eq(courses.deckId, card.deckId), inCurriculumWorkspace(courses.workspaceId, workspaceId)),
    )
    .get()
  return byDeck?.id ?? null
}

/** Count one practice attempt on a lesson (starts the lesson if needed). */
export function recordLessonAttempt(
  scope: ContentScope,
  lessonId: number,
  correct: boolean,
  learner: string,
  database?: LearningHubDB,
): void {
  const workspaceId = requireContentScope(scope, 'recordLessonAttempt')
  withTransaction((tx) => {
    const stamp = now()
    const existing = tx
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, learner),
          eq(lessonProgress.lessonId, lessonId),
          inCurriculumWorkspace(lessonProgress.workspaceId, workspaceId),
        ),
      )
      .get()
    if (existing) {
      tx.update(lessonProgress)
        .set({
          attempts: existing.attempts + 1,
          correct: existing.correct + (correct ? 1 : 0),
          updatedAt: stamp,
        })
        .where(eq(lessonProgress.id, existing.id))
        .run()
    } else {
      tx.insert(lessonProgress)
        .values({
          workspaceId,
          lessonId,
          userId: learner,
          startedAt: stamp,
          updatedAt: stamp,
          attempts: 1,
          correct: correct ? 1 : 0,
        })
        .run()
    }
  }, database)
}

// ─── projects, exam, certificate ────────────────────────────────────────────

/**
 * Update one learner's ticked checklist on a stage; the stage completes for them when every item is
 * ticked (#7072).
 *
 * The write lands in `course_project_stage_progress`, keyed on the stage and the learner, and the
 * stage row is not touched: its `checked` and `completedAt` columns are legacy, they belong to
 * whoever wrote last, and nothing decides anything from them any more. The learner is the caller's,
 * passed in by the route from the principal, never from the request body.
 */
export function setStageChecks(
  scope: ContentScope,
  stageId: number,
  learner: string,
  checked: boolean[],
  database?: LearningHubDB,
): (typeof courseProjectStages.$inferSelect & { checked: boolean[]; completedAt: string | null }) | null {
  const workspaceId = requireContentScope(scope, 'setStageChecks')
  return withTransaction((tx) => {
    const stage = tx
      .select()
      .from(courseProjectStages)
      .where(
        and(
          eq(courseProjectStages.id, stageId),
          inCurriculumWorkspace(courseProjectStages.workspaceId, workspaceId),
        ),
      )
      .get()
    if (!stage) return null
    const normalized = stage.checklist.map((_, i) => Boolean(checked[i]))
    const done = stage.checklist.length === 0 ? Boolean(checked[0]) : normalized.every(Boolean)
    const at = now()
    const existing = tx
      .select()
      .from(courseProjectStageProgress)
      .where(
        and(
          eq(courseProjectStageProgress.stageId, stageId),
          eq(courseProjectStageProgress.learnerId, learner),
        ),
      )
      .get()
    // A stage that was finished stays finished while its items stay ticked: the completion instant is
    // the one it was first given, which is what the certificate's audit is dated against.
    const completedAt = done ? (existing?.completedAt ?? at) : null
    if (existing) {
      tx.update(courseProjectStageProgress)
        .set({ checked: normalized, completedAt, updatedAt: at })
        .where(eq(courseProjectStageProgress.id, existing.id))
        .run()
    } else {
      tx.insert(courseProjectStageProgress)
        .values({
          workspaceId,
          stageId,
          learnerId: learner,
          checked: normalized,
          completedAt,
          updatedAt: at,
        })
        .run()
    }
    return { ...stage, checked: normalized, completedAt }
  }, database)
}

export interface RecordAttemptOptions {
  database?: LearningHubDB
  /** The bank and version the exam drew from, when it drew from one (LMS-210 rule 3). */
  bank?: { bankId: number; bankVersion: number } | null
  /** Who sat it. Stored so the next learner on the same database does not inherit it. */
  learner?: string | null
  /**
   * How many questions the exam asked. Required, not optional: the core rule refuses a results array
   * whose length is not the question count, and a caller that cannot say the count cannot prove its
   * own array is well formed. This is the reason the option is here rather than defaulted.
   */
  questionCount: number
  /** What the learner answered, in exam order, kept for the review (LMS-226 rule 3). */
  answers?: unknown[] | null
}

export type RecordAttemptResult =
  { ok: true; score: number; passed: boolean | null } | { ok: false; error: AttemptError }

/**
 * Store a final-exam attempt (append-only; a learner's delete marks the row, see 3829) from
 * per-question scores. The core rule validates the attempt here rather than at the route, so no
 * caller — a second route, a backfill, a repair script — can store a score above 1 or an array that
 * does not match the exam. A refusal stores nothing and says why (LMS-223).
 */
export function recordExamAttempt(
  scope: ContentScope,
  courseId: number,
  results: number[],
  /** The mark in force for this attempt, or null when the course states none (LMS-225 rule 7). */
  passScore: number | null,
  options: RecordAttemptOptions,
): RecordAttemptResult {
  const workspaceId = requireContentScope(scope, 'recordExamAttempt')
  const score = results.length ? results.reduce((a, b) => a + b, 0) / results.length : 0
  const takenAt = now()
  const refusal = validateAttempt({ score, results, questionCount: options.questionCount, takenAt })
  if (refusal) return { ok: false, error: refusal }
  // The core rule, not a comparison here: with no pass mark the stored result is null, never a fail.
  const passed = decidePassed(score, passScore)
  withTransaction((tx) => {
    const row = tx
      .insert(courseExamAttempts)
      .values({
        workspaceId,
        courseId,
        score,
        passed,
        results,
        takenAt,
        learnerId: options.learner ?? null,
        answers: options.answers ?? null,
        bankId: options.bank?.bankId ?? null,
        bankVersion: options.bank?.bankVersion ?? null,
      })
      .returning()
      .all()[0]!
    // The outcome is what a certificate is decided on, and the attempt belongs to the learner rather
    // than to a course or a workspace, so the chain row is keyed to the learner. An attempt with no
    // learner has no principal to key to, and writes no row rather than a row under a guessed key:
    // the attempt itself still records the null, and the reads that decide eligibility already leave
    // those rows out.
    if (options.learner) {
      const title =
        tx
          .select({ title: courses.title })
          .from(courses)
          .where(
            and(eq(courses.id, courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)),
          )
          .all()[0]?.title ?? null
      appendAuditEvent(tx as unknown as LearningHubDB, {
        scope: 'principal',
        scopeKey: options.learner,
        workspaceId: null,
        actor: options.learner,
        action: 'exam_attempt.recorded',
        target: String(courseId),
        targetTitle: title,
        oldValue: null,
        newValue: {
          attemptId: row.id,
          score,
          passed,
          passScore,
          questionCount: options.questionCount,
          bank: options.bank ?? null,
        },
      })
    }
  }, options.database)
  return { ok: true, score, passed }
}

/**
 * A certificate code no row holds yet.
 *
 * `certificates_code_idx` is unique, so a collision is a refused insert inside the issue transaction
 * rather than a slow one: the whole issue is lost for a code somebody already holds. `certificateCode`
 * gives 40 bits, so the first collision arrives around a million certificates and this loop costs one
 * extra read per issue until then. The migration that split a course's shared certificate row into one
 * per learner has the same loop (`542-certificate-learner-key.ts`, `nextCode`), and 64 attempts is
 * that loop's number.
 *
 * Lengthening the code is not the fix: it is read off paper and the certificates already issued carry
 * this shape. What holds 40 bits up is the per-address limiter on the verify route, not the entropy.
 */
function unusedCertificateCode(handle: LearningHubDB | Transaction): string {
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const candidate = certificateCode()
    const taken = handle
      .select({ id: certificates.id })
      .from(certificates)
      .where(eq(certificates.code, candidate))
      .get()
    if (!taken) return candidate
  }
  throw new Error('issueCertificate: no free certificate code')
}

/**
 * Issue (or return the existing) certificate when the course rules are met.
 * Returns `{ issued: null, missing }` when not yet eligible.
 */
export function issueCertificate(
  scope: ContentScope,
  courseId: number,
  learner: string,
  database?: LearningHubDB,
): { issued: typeof certificates.$inferSelect | null; missing: string[] } {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'issueCertificate')
  const overview = getCourseOverview(scope, courseId, learner, db)
  if (!overview) return { issued: null, missing: ['Course not found'] }
  if (overview.certificate.issued) return { issued: overview.certificate.issued, missing: [] }
  if (!overview.certificate.eligible) return { issued: null, missing: overview.certificate.missing }
  const issuedAtNow = now()
  const validity = db
    .select({ months: courseCertificateValidity.months })
    .from(courseCertificateValidity)
    .where(
      and(
        eq(courseCertificateValidity.courseId, courseId),
        inCurriculumWorkspace(courseCertificateValidity.workspaceId, workspaceId),
      ),
    )
    .all()[0]
  const issued = withTransaction((tx) => {
    const [row] = tx
      .insert(certificates)
      .values({
        workspaceId,
        courseId,
        userId: learner,
        code: unusedCertificateCode(tx),
        issuedAt: issuedAtNow,
        expiresAt: expiryFrom(issuedAtNow, validity?.months ?? null),
        snapshot: {
          title: overview.course.title,
          level: overview.course.level,
          lessons: overview.course.progress.total,
          estHours: overview.course.estHours,
          examScore: overview.exam?.bestScore ?? null,
          projects: overview.projects.map((p) => p.title),
        },
      })
      .returning()
      .all()
    return row!
  }, db)
  return { issued, missing: [] }
}
