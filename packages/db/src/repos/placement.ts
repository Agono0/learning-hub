/**
 * Learner placement persistence (spec 20.7, LMS-081). The rules live in
 * `@learning-hub/core/courses` (`placement.ts`); this file reads the course's pinned question bank,
 * grades a submission on the server, and reads and writes `placement_results`.
 *
 * Nothing here locks a lesson and nothing here writes for a learner who skipped: the only write is
 * `recordPlacement`, and it runs only when a check was actually taken. Answers are graded here, never
 * trusted from the client.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import {
  eligiblePlacementItems,
  placeLearner,
  placementMinutes,
  placementRetake,
  placementUnitOf,
  publicPlacementItem,
  selectPlacementItems,
  PLACEMENT_MAX_ITEMS,
  type BankItem,
  type PlacementAnswer,
  type PublicPlacementItem,
  type RetakeState,
  type UnitTally,
} from '@learning-hub/core/courses'
import { gradeExercise } from '@learning-hub/core/practice'
import type { Exercise } from '@learning-hub/core/practice'
import { getDb, type LearningHubDB } from '../client'
import { courses, lessons, placementResults, units } from '../schema'
import { examItemsForCourse } from './question-banks'
import { courseWorkspaceId } from './curriculum'

export interface PlacementUnit {
  id: number
  slug: string
  title: string
}

export interface PlacementSummary {
  id: number
  correctCount: number
  itemCount: number
  placedUnit: PlacementUnit | null
  perUnit: UnitTally[]
  createdAt: number
}

export type PlacementOffer =
  | { ok: false; error: 'unknown_course' | 'not_open' | 'no_check' }
  | {
      ok: true
      items: PublicPlacementItem[]
      minutes: number
      maxItems: number
      bankVersion: number
      retake: RetakeState
      latest: PlacementSummary | null
      /** Where a learner who skips starts: the course's first lesson. */
      firstLesson: { id: number; title: string } | null
    }

export type PlacementFailure =
  'unknown_course' | 'not_open' | 'no_check' | 'too_soon' | 'nothing_answered'

export type PlacementRecord =
  | { ok: true; result: PlacementSummary }
  | { ok: false; error: PlacementFailure; opensAt?: number | null }

function courseUnits(db: LearningHubDB, courseId: number): PlacementUnit[] {
  return db
    .select({ id: units.id, slug: units.slug, title: units.title })
    .from(units)
    .where(eq(units.courseId, courseId))
    .orderBy(asc(units.order), asc(units.id))
    .all()
    .filter((u): u is { id: number; slug: string; title: string } => !!u.slug)
}

function openCourse(db: LearningHubDB, courseId: number) {
  const row = db
    .select({ publishedAt: courses.publishedAt, archivedAt: courses.archivedAt })
    .from(courses)
    .where(eq(courses.id, courseId))
    .get()
  if (!row) return 'unknown_course' as const
  if (row.publishedAt === null || row.archivedAt !== null) return 'not_open' as const
  return 'open' as const
}

/** The items this course's check draws, in course order, from the bank version it pinned. */
function drawn(db: LearningHubDB, courseId: number, unitList: PlacementUnit[]) {
  const bank = examItemsForCourse({ workspaceId: courseWorkspaceId(courseId, db) }, courseId, db)
  if (!bank) return null
  const slugs = unitList.map((u) => u.slug)
  const items = selectPlacementItems(eligiblePlacementItems(bank.items, slugs), slugs)
  return items.length > 0 ? { items, bankVersion: bank.bankVersion } : null
}

function summaryOf(
  row: typeof placementResults.$inferSelect,
  unitList: PlacementUnit[],
): PlacementSummary {
  return {
    id: row.id,
    correctCount: row.correctCount,
    itemCount: row.itemCount,
    placedUnit: unitList.find((u) => u.id === row.placedUnitId) ?? null,
    perUnit: row.perUnit,
    createdAt: row.createdAt,
  }
}

/** The newest result for a learner in a course, or null when they never took the check. */
export function latestPlacement(
  userId: string,
  courseId: number,
  database?: LearningHubDB,
): PlacementSummary | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(placementResults)
    .where(and(eq(placementResults.userId, userId), eq(placementResults.courseId, courseId)))
    .orderBy(desc(placementResults.createdAt), desc(placementResults.id))
    .get()
  return row ? summaryOf(row, courseUnits(db, courseId)) : null
}

/** Every check this learner took in the course, newest first (the earlier ones are history). */
export function placementHistory(
  userId: string,
  courseId: number,
  database?: LearningHubDB,
): PlacementSummary[] {
  const db = database ?? getDb()
  const unitList = courseUnits(db, courseId)
  return db
    .select()
    .from(placementResults)
    .where(and(eq(placementResults.userId, userId), eq(placementResults.courseId, courseId)))
    .orderBy(desc(placementResults.createdAt), desc(placementResults.id))
    .all()
    .map((r) => summaryOf(r, unitList))
}

function firstLessonOf(db: LearningHubDB, courseId: number) {
  return (
    db
      .select({ id: lessons.id, title: lessons.title })
      .from(lessons)
      .innerJoin(units, eq(units.id, lessons.unitId))
      .where(eq(units.courseId, courseId))
      .orderBy(asc(units.order), asc(units.id), asc(lessons.order), asc(lessons.id))
      .get() ?? null
  )
}

/** What the placement screen shows: the items without their answers, the retake state, the result. */
export function placementOffer(
  userId: string,
  courseId: number,
  now: number = Date.now(),
  database?: LearningHubDB,
): PlacementOffer {
  const db = database ?? getDb()
  const state = openCourse(db, courseId)
  if (state !== 'open') return { ok: false, error: state }
  const unitList = courseUnits(db, courseId)
  const pick = drawn(db, courseId, unitList)
  if (!pick) return { ok: false, error: 'no_check' }
  const latest = latestPlacement(userId, courseId, db)
  const items = pick.items
    .map((i) => publicPlacementItem(i))
    .filter((i): i is PublicPlacementItem => i !== null)
  return {
    ok: true,
    items,
    minutes: placementMinutes(items.length),
    maxItems: PLACEMENT_MAX_ITEMS,
    bankVersion: pick.bankVersion,
    retake: placementRetake(latest?.createdAt ?? null, now),
    latest,
    firstLesson: firstLessonOf(db, courseId),
  }
}

/**
 * Grades a submitted check and keeps it. `answers` maps an item key to the answer the exercise's
 * grader expects. A key that was not drawn is ignored; a drawn item with no answer counts as not
 * right. A submission with no answer at all places nobody and writes nothing.
 */
export function recordPlacement(
  userId: string,
  courseId: number,
  answers: Record<string, unknown>,
  now: number = Date.now(),
  database?: LearningHubDB,
): PlacementRecord {
  const db = database ?? getDb()
  const state = openCourse(db, courseId)
  if (state !== 'open') return { ok: false, error: state }
  const unitList = courseUnits(db, courseId)
  const pick = drawn(db, courseId, unitList)
  if (!pick) return { ok: false, error: 'no_check' }
  const latest = latestPlacement(userId, courseId, db)
  const retake = placementRetake(latest?.createdAt ?? null, now)
  if (!retake.allowed) return { ok: false, error: 'too_soon', opensAt: retake.opensAt }
  if (!pick.items.some((i) => Object.prototype.hasOwnProperty.call(answers, i.key))) {
    return { ok: false, error: 'nothing_answered' }
  }
  const graded: PlacementAnswer[] = pick.items.map((i: BankItem) => ({
    unit: placementUnitOf(i.exercise) ?? '',
    score: Object.prototype.hasOwnProperty.call(answers, i.key)
      ? gradeExercise(i.exercise as unknown as Exercise, answers[i.key]).score
      : 0,
  }))
  const outcome = placeLearner(
    unitList.map((u) => u.slug),
    graded,
  )
  if (!outcome) return { ok: false, error: 'nothing_answered' }
  const placed = unitList.find((u) => u.slug === outcome.placedUnit) ?? null
  const row = db
    .insert(placementResults)
    .values({
      userId,
      courseId,
      correctCount: outcome.rightCount,
      itemCount: outcome.itemCount,
      placedUnitId: placed?.id ?? null,
      perUnit: outcome.perUnit,
      bankVersion: pick.bankVersion,
      createdAt: now,
    })
    .returning()
    .all()[0]!
  return { ok: true, result: summaryOf(row, unitList) }
}
