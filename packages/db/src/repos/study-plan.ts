/**
 * Study Plan repository — weekly study template, workload distribution,
 * rest-day handling, and exam timeline integration.
 */
import { and, asc, eq, lte, ne, sql } from 'drizzle-orm'
import { buildStudyPlan, type PlanCourse, type WeeklyPlan } from '@learning-hub/core/study-plan'
import { computePace, type PaceResult } from '@learning-hub/core/exam-prep/pace'
import { getDb, type LearningHubDB } from '../client'
import { cards, examDates, lessons, studyPlans, units } from '../schema'
import { listCourses } from './learning'
import { inCurriculumWorkspace } from './curriculum-scope'
import type { ContentScope } from './content-scope'

export type StudyPlanRow = typeof studyPlans.$inferSelect

export interface SaveStudyPlanInput {
  weeklyMinutes: number
  restDay?: number | null
  plan: WeeklyPlan
}

/**
 * Fetch active courses and exam deadlines shaped for the study planner.
 */
export function getPlanCourses(opts: {
  learner: string
  /** The caller's workspace (#7074): the planner lists the courses that workspace holds. */
  workspaceId: string | null
  db?: LearningHubDB
}): PlanCourse[] {
  const db = opts.db ?? getDb()
  const catalog = listCourses({ workspaceId: opts.workspaceId }, opts.learner, opts.db)
  const exams = db
    .select({ courseId: examDates.courseId, date: examDates.date })
    .from(examDates)
    .where(inCurriculumWorkspace(examDates.workspaceId, opts.workspaceId))
    .all()
  const examByCourse = new Map<number, string>()
  for (const e of exams) {
    if (e.courseId != null) examByCourse.set(e.courseId, e.date)
  }

  return catalog.map((c) => ({
    courseId: c.id,
    title: c.title,
    estHours: c.estHours ?? 4,
    progressFraction: c.progress.total > 0 ? c.progress.completed / c.progress.total : 0,
    examDate: examByCourse.get(c.id) ?? null,
  }))
}

/**
 * Get the currently active saved weekly study plan.
 */
export function getSavedStudyPlan(opts: { db?: LearningHubDB } = {}): StudyPlanRow | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(studyPlans).orderBy(asc(studyPlans.id)).limit(1).all()
  return row ?? null
}

/**
 * Save or update the single weekly study plan template.
 */
export function saveStudyPlan(
  input: SaveStudyPlanInput,
  opts: { db?: LearningHubDB } = {},
): StudyPlanRow {
  const db = opts.db ?? getDb()
  const nowIso = new Date().toISOString()
  const existing = getSavedStudyPlan({ db })

  const values = {
    weeklyMinutes: input.weeklyMinutes,
    restDay: input.restDay ?? null,
    plan: input.plan as unknown as Record<string, unknown>,
    updatedAt: nowIso,
  }

  if (existing) {
    const [row] = db
      .update(studyPlans)
      .set(values)
      .where(eq(studyPlans.id, existing.id))
      .returning()
      .all()
    return row!
  }

  const [row] = db
    .insert(studyPlans)
    .values({ ...values, createdAt: nowIso })
    .returning()
    .all()
  return row!
}

/**
 * Generate a new weekly plan from live course progress and save it.
 */
export function generateAndSaveStudyPlan(
  input: { weeklyMinutes: number; restDay?: number | null },
  opts: { learner: string; workspaceId: string | null; db?: LearningHubDB },
): { plan: WeeklyPlan; record: StudyPlanRow } {
  const db = opts.db ?? getDb()
  const courses = getPlanCourses({ learner: opts.learner, workspaceId: opts.workspaceId, db })
  const plan = buildStudyPlan(courses, input)
  const record = saveStudyPlan(
    { weeklyMinutes: input.weeklyMinutes, restDay: input.restDay, plan },
    { db },
  )
  return { plan, record }
}

/**
 * Delete all saved study plans.
 */
export function deleteStudyPlan(opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  const res = db.delete(studyPlans).run()
  return (res?.changes ?? 0) > 0
}

export interface CoursePace extends PaceResult {
  courseId: number
  examId: number
  examTitle: string
  examDate: string
}

/**
 * PLN-121: one pace per course that has a future exam. Only the nearest exam of a course is
 * used (PLN-120 rule 3); an exam with no course has no lessons and gets no pace. `today` is the
 * caller's local day key.
 */
export function getCoursePaces(
  input: { today: string; weeklyMinutes: number; restDay: number | null },
  opts: { workspaceId: string | null; db?: LearningHubDB },
): CoursePace[] {
  const db = opts.db ?? getDb()
  const exams = db
    .select()
    .from(examDates)
    .where(inCurriculumWorkspace(examDates.workspaceId, opts.workspaceId))
    .orderBy(asc(examDates.date))
    .all()
  const nearest = new Map<number, (typeof exams)[number]>()
  for (const e of exams) {
    if (e.courseId == null || e.date < input.today) continue
    if (!nearest.has(e.courseId)) nearest.set(e.courseId, e)
  }
  const out: CoursePace[] = []
  for (const [courseId, exam] of nearest) {
    const rows = db
      .select({ estMinutes: lessons.estMinutes, completedAt: lessons.completedAt })
      .from(lessons)
      .innerJoin(units, eq(lessons.unitId, units.id))
      .where(
        and(
          eq(units.courseId, courseId),
          inCurriculumWorkspace(lessons.workspaceId, opts.workspaceId),
          inCurriculumWorkspace(units.workspaceId, opts.workspaceId),
        ),
      )
      .all()
    const pace = computePace({
      lessons: rows.map((r) => ({ estMinutes: r.estMinutes, completed: r.completedAt !== null })),
      today: input.today,
      examDate: exam.date,
      restDay: input.restDay,
      weeklyMinutes: input.weeklyMinutes,
    })
    out.push({ courseId, examId: exam.id, examTitle: exam.title, examDate: exam.date, ...pace })
  }
  return out
}

/**
 * PLN-130 rule 2: reviews due by `endIso` (end of the learner's local day), overdue included.
 * Unseen new cards and suspended cards are not on the calendar.
 */
export function countReviewsDueBy(
  endIso: string,
  /** `scope` counts one workspace's due cards (#7089). Omit to count every workspace. */
  opts: { db?: LearningHubDB; scope?: ContentScope } = {},
): number {
  const db = opts.db ?? getDb()
  const [row] = db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        eq(cards.suspended, false),
        ne(cards.state, 0),
        lte(cards.due, endIso),
        opts.scope ? inCurriculumWorkspace(cards.workspaceId, opts.scope.workspaceId) : undefined,
      ),
    )
    .all()
  return Number(row?.n ?? 0)
}
