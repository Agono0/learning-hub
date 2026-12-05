/**
 * Gradebook persistence (spec LMS-008). The rules live in `@learning-hub/core/grading`; this file
 * reads and writes `grade_categories`, `grade_periods`, `grade_items`, `gradebook_settings` and
 * `grade_history`. A weight change is recorded with who made it, and the missing rule is stated.
 */
import { asc, eq } from 'drizzle-orm'
import {
  courseTotal,
  itemsInPeriod,
  periodsOverlap,
  weightsSum,
  weightsWarning,
  type GradebookTotal,
  type GradeCategory,
  type GradeItem,
  type GradePeriod,
  type MissingRule,
} from '@learning-hub/core/grading'
import { getDb, type LearningHubDB } from '../client'
import {
  assignments,
  attemptMarks,
  gradeCategories,
  gradeHistory,
  gradeItems,
  gradePeriods,
  gradebookSettings,
  submissions,
} from '../schema'

export interface GradebookFailure {
  code: 'not_found' | 'periods_overlap' | 'bad_rule'
  detail?: string
}

export interface GradebookView {
  courseId: number
  categories: GradeCategory[]
  periods: GradePeriod[]
  items: GradeItem[]
  missing: MissingRule
  weights: number
  warning: string | null
  total: GradebookTotal
  history: { action: string; detail: string; actorId: string; at: number }[]
}

export function categoriesOf(courseId: number, db: LearningHubDB = getDb()): GradeCategory[] {
  return db
    .select()
    .from(gradeCategories)
    .where(eq(gradeCategories.courseId, courseId))
    .orderBy(asc(gradeCategories.sortOrder))
    .all()
    .map((row) => ({ id: String(row.id), label: row.label, weight: row.weight }))
}

export function periodsOf(courseId: number, db: LearningHubDB = getDb()): GradePeriod[] {
  return db
    .select()
    .from(gradePeriods)
    .where(eq(gradePeriods.courseId, courseId))
    .orderBy(asc(gradePeriods.fromAt))
    .all()
    .map((row) => ({ id: String(row.id), label: row.label, from: row.fromAt, to: row.toAt }))
}

export function missingRuleOf(courseId: number, db: LearningHubDB = getDb()): MissingRule {
  const row = db
    .select()
    .from(gradebookSettings)
    .where(eq(gradebookSettings.courseId, courseId))
    .all()[0]
  return (row?.missingRule as MissingRule) ?? 'skip'
}

/** Items come from the course assignments, with their released mark when one exists. */
export function itemsOf(courseId: number, db: LearningHubDB = getDb()): GradeItem[] {
  const rows = db.select().from(assignments).where(eq(assignments.courseId, courseId)).all()
  const placements = db.select().from(gradeItems).where(eq(gradeItems.courseId, courseId)).all()
  return rows.map((assignment) => {
    const placement = placements.find((row) => row.assignmentId === assignment.id)
    const released = db
      .select({ value: attemptMarks.releasedValue })
      .from(attemptMarks)
      .innerJoin(submissions, eq(submissions.id, attemptMarks.submissionId))
      .where(eq(submissions.assignmentId, assignment.id))
      .all()[0]
    return {
      id: String(assignment.id),
      label: assignment.title,
      categoryId: placement?.categoryId ?? null,
      points: released?.value ?? null,
      maximum: assignment.pointsMax ?? 0,
      excluded: Boolean(placement?.excluded),
      periodId: placement?.periodId ?? null,
    }
  })
}

function record(
  db: LearningHubDB,
  courseId: number,
  action: string,
  detail: string,
  actorId: string,
  now: number,
) {
  db.insert(gradeHistory).values({ courseId, action, detail, actorId, at: now }).run()
}

/** Replace the categories. A weight that changed is written to the history with who changed it. */
export function setCategories(
  courseId: number,
  categories: { label: string; weight: number }[],
  actorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: GradebookView } | ({ ok: false } & GradebookFailure) {
  const before = categoriesOf(courseId, db)
  const byLabel = new Map(before.map((category) => [category.label, category.weight]))
  db.delete(gradeCategories).where(eq(gradeCategories.courseId, courseId)).run()
  categories.forEach((category, index) => {
    db.insert(gradeCategories)
      .values({ courseId, label: category.label, weight: category.weight, sortOrder: index })
      .run()
    const previous = byLabel.get(category.label)
    if (previous !== undefined && previous !== category.weight) {
      record(
        db,
        courseId,
        'weight_changed',
        `${category.label} from ${previous} to ${category.weight}`,
        actorId,
        now,
      )
    }
  })
  if (before.length === 0 && categories.length > 0) {
    record(db, courseId, 'categories_set', `${categories.length} categories`, actorId, now)
  }
  return { ok: true, view: gradebookOf(courseId, now, db) }
}

export function setPeriods(
  courseId: number,
  periods: { label: string; from: number; to: number }[],
  actorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: GradebookView } | ({ ok: false } & GradebookFailure) {
  const candidate: GradePeriod[] = periods.map((period, index) => ({
    id: String(index + 1),
    label: period.label,
    from: period.from,
    to: period.to,
  }))
  if (periodsOverlap(candidate)) {
    return { ok: false, code: 'periods_overlap', detail: 'two grading periods share a date' }
  }
  db.delete(gradePeriods).where(eq(gradePeriods.courseId, courseId)).run()
  for (const period of periods) {
    db.insert(gradePeriods)
      .values({ courseId, label: period.label, fromAt: period.from, toAt: period.to })
      .run()
  }
  record(db, courseId, 'periods_set', `${periods.length} periods`, actorId, now)
  return { ok: true, view: gradebookOf(courseId, now, db) }
}

/** Put one assignment in a category and a period, or leave it out of the total. */
export function setItem(
  courseId: number,
  input: {
    assignmentId: number
    categoryId?: string | null
    periodId?: string | null
    excluded?: boolean
  },
  actorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: GradebookView } | ({ ok: false } & GradebookFailure) {
  const assignment = db
    .select()
    .from(assignments)
    .where(eq(assignments.id, input.assignmentId))
    .all()[0]
  if (!assignment) return { ok: false, code: 'not_found' }
  const existing = db
    .select()
    .from(gradeItems)
    .where(eq(gradeItems.assignmentId, input.assignmentId))
    .all()[0]
  const values = {
    courseId,
    assignmentId: input.assignmentId,
    categoryId: input.categoryId ?? existing?.categoryId ?? null,
    periodId: input.periodId ?? existing?.periodId ?? null,
    excluded: input.excluded ?? existing?.excluded ?? false,
  }
  if (existing) {
    db.update(gradeItems).set(values).where(eq(gradeItems.id, existing.id)).run()
  } else {
    db.insert(gradeItems).values(values).run()
  }
  record(db, courseId, 'item_set', `${assignment.title}`, actorId, now)
  return { ok: true, view: gradebookOf(courseId, now, db) }
}

export function setMissingRule(
  courseId: number,
  rule: string,
  actorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: GradebookView } | ({ ok: false } & GradebookFailure) {
  if (rule !== 'skip' && rule !== 'zero') return { ok: false, code: 'bad_rule' }
  const existing = db
    .select()
    .from(gradebookSettings)
    .where(eq(gradebookSettings.courseId, courseId))
    .all()[0]
  if (existing) {
    db.update(gradebookSettings)
      .set({ missingRule: rule })
      .where(eq(gradebookSettings.id, existing.id))
      .run()
  } else {
    db.insert(gradebookSettings).values({ courseId, missingRule: rule }).run()
  }
  record(db, courseId, 'missing_rule', rule, actorId, now)
  return { ok: true, view: gradebookOf(courseId, now, db) }
}

export function gradebookOf(
  courseId: number,
  _now: number = Date.now(),
  db: LearningHubDB = getDb(),
): GradebookView {
  const categories = categoriesOf(courseId, db)
  const periods = periodsOf(courseId, db)
  const items = itemsOf(courseId, db)
  const missing = missingRuleOf(courseId, db)
  const counted =
    periods.length > 0 ? periods.flatMap((period) => itemsInPeriod(items, period)) : items
  return {
    courseId,
    categories,
    periods,
    items,
    missing,
    weights: weightsSum(categories),
    warning: weightsWarning(categories),
    total: courseTotal(counted.length > 0 ? counted : items, categories, missing),
    history: db
      .select()
      .from(gradeHistory)
      .where(eq(gradeHistory.courseId, courseId))
      .all()
      .map((row) => ({ action: row.action, detail: row.detail, actorId: row.actorId, at: row.at })),
  }
}
