import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  deleteStudyPlan,
  examDates,
  generateAndSaveStudyPlan,
  courses,
  getCoursePaces,
  getPlanCourses,
  lessons,
  units,
  getSavedStudyPlan,
  initDb,
  saveStudyPlan,
  setDb,
  studyPlans,
  tracks,
  type LearningHubDB,
} from '../src/index'

let testDb: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-study-plan-'))
  testDb = await initDb({ path: join(tmp, 'study-plan.db') })
  setDb(testDb)
})

beforeEach(() => {
  testDb.delete(studyPlans).run()
  testDb.delete(examDates).run()
})

afterAll(() => {
  try {
    ;(testDb as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('study-plan repository', () => {
  it('saves, retrieves, updates, and deletes weekly study plans', () => {
    const initial = getSavedStudyPlan()
    expect(initial).toBeNull()

    const saved = saveStudyPlan({
      weeklyMinutes: 180,
      restDay: 0,
      plan: {
        weeks: 4,
        weeklyMinutes: 180,
        restDay: 0,
        blocks: [
          { day: 1, minutes: 60, courseId: null, label: 'Review' },
          { day: 2, minutes: 60, courseId: null, label: 'Theory' },
          { day: 3, minutes: 60, courseId: null, label: 'Practice' },
        ],
      },
    })

    expect(saved.id).toBeGreaterThan(0)
    expect(saved.weeklyMinutes).toBe(180)
    expect(saved.restDay).toBe(0)

    const retrieved = getSavedStudyPlan()
    expect(retrieved).not.toBeNull()
    expect(retrieved?.id).toBe(saved.id)

    // Update existing plan
    const updated = saveStudyPlan({
      weeklyMinutes: 240,
      restDay: 6,
      plan: {
        weeks: 3,
        weeklyMinutes: 240,
        restDay: 6,
        blocks: [],
      },
    })
    expect(updated.id).toBe(saved.id)
    expect(updated.weeklyMinutes).toBe(240)
    expect(updated.restDay).toBe(6)

    // Delete
    const deleted = deleteStudyPlan()
    expect(deleted).toBe(true)
    expect(getSavedStudyPlan()).toBeNull()
  })

  it('generates and saves plan from current course catalog and exam dates', () => {
    const courses = getPlanCourses({ learner: 'me', workspaceId: null })
    expect(Array.isArray(courses)).toBe(true)

    const { plan, record } = generateAndSaveStudyPlan(
      { weeklyMinutes: 200, restDay: 0 },
      { learner: 'me', workspaceId: null },
    )

    expect(plan.weeklyMinutes).toBe(200)
    expect(record.weeklyMinutes).toBe(200)
    expect(getSavedStudyPlan()).not.toBeNull()
  })
})

describe('course pace (PLN-121)', () => {
  it('uses the nearest future exam per course and the lessons left', () => {
    const [t] = testDb.insert(tracks).values({ title: 'T' }).returning().all()
    const [c] = testDb
      .insert(courses)
      .values({ trackId: t!.id, title: 'Pace course' })
      .returning()
      .all()
    const [u] = testDb.insert(units).values({ courseId: c!.id, title: 'U1' }).returning().all()
    testDb
      .insert(lessons)
      .values([
        { unitId: u!.id, title: 'a', estMinutes: 100 },
        { unitId: u!.id, title: 'b', estMinutes: 100 },
        { unitId: u!.id, title: 'c', estMinutes: 100, completedAt: '2026-11-01T00:00:00.000Z' },
        { unitId: u!.id, title: 'd', estMinutes: null },
      ])
      .run()
    testDb
      .insert(examDates)
      .values([
        { courseId: c!.id, title: 'Past', date: '2026-11-01' },
        { courseId: c!.id, title: 'Far', date: '2026-12-20' },
        { courseId: c!.id, title: 'Near', date: '2026-12-04' },
        { courseId: null, title: 'No course', date: '2026-12-04' },
      ])
      .run()
    const paces = getCoursePaces(
      { today: '2026-11-29', weeklyMinutes: 1400, restDay: null },
      { db: testDb, workspaceId: null },
    )
    expect(paces).toHaveLength(1)
    expect(paces[0]).toMatchObject({
      examTitle: 'Near',
      remainingLessons: 3,
      estimatedLessons: 1,
      remainingMinutes: 300,
      studyDaysLeft: 5,
      minutesPerDay: 60,
      state: 'on-pace',
    })
  })
})

describe('reviews due today (PLN-130)', () => {
  it('counts seen, unsuspended cards due by the end of the day', async () => {
    const { decks, cards } = await import('../src/index')
    const [d] = testDb.insert(decks).values({ name: 'Due deck' }).returning().all()
    const mk = (state: number, due: string, suspended = false) => ({
      deckId: d!.id,
      type: 'basic' as const,
      content: { basic: { front: 'q', back: 'a' } },
      due,
      state,
      suspended,
    })
    testDb
      .insert(cards)
      .values([
        mk(2, '2026-11-29T08:00:00.000Z'),
        mk(2, '2026-11-20T08:00:00.000Z'),
        mk(0, '2026-11-29T08:00:00.000Z'),
        mk(2, '2026-11-29T08:00:00.000Z', true),
        mk(2, '2026-11-30T08:00:00.000Z'),
      ])
      .run()
    const { countReviewsDueBy } = await import('../src/index')
    expect(countReviewsDueBy('2026-11-29T23:59:59.999Z', { db: testDb })).toBe(2)
  })
})
