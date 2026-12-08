/**
 * The learner journey through an imported course, end to end at the
 * repository level: catalog → overview → lesson → practice → completion →
 * project stages → final exam → certificate.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { parseCurriculum } from '@learning-hub/core/curriculum'
import { initDb, getRawDb, type LearningHubDB } from '../src/index'
import { lessons } from '../src/schema'
import {
  completeLesson,
  getCourseOverview,
  getLessonView,
  importCurriculum,
  issueCertificate,
  lessonIdForCard,
  listCourses,
  recordExamAttempt,
  recordLessonAttempt,
  reopenLesson,
  setStageChecks,
  startLesson,
} from '../src/repos'

let dir: string
let db: LearningHubDB
let courseId: number
let sharedRaw: { close: () => void }
const extraHandles: { close: () => void }[] = []
const extraDirs: string[] = []

/**
 * A database and course of its own, so a test never depends on what an earlier test left behind.
 * Two cases below issue a certificate, and a certificate is durable state: sharing one database
 * made the later case red from the earlier case's rows rather than from its own behaviour.
 */
async function freshCourse(): Promise<{ db: LearningHubDB; courseId: number }> {
  const freshDir = mkdtempSync(join(tmpdir(), 'lh-learning-'))
  const fresh = await initDb({ path: join(freshDir, 'test.db') })
  extraHandles.push(getRawDb())
  extraDirs.push(freshDir)
  const file = resolve(__dirname, '../../../curricula/examples/sql-essentials.yaml')
  const parsed = parseCurriculum(readFileSync(file, 'utf8'), { filename: file })
  if (!parsed.ok) throw new Error('fixture invalid')
  return {
    db: fresh,
    courseId: importCurriculum({ workspaceId: null }, parsed.course, fresh).courseId,
  }
}

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'lh-learning-'))
  db = await initDb({ path: join(dir, 'test.db') })
  sharedRaw = getRawDb()
  const file = resolve(__dirname, '../../../curricula/examples/sql-essentials.yaml')
  const parsed = parseCurriculum(readFileSync(file, 'utf8'), { filename: file })
  if (!parsed.ok) throw new Error('fixture invalid')
  courseId = importCurriculum({ workspaceId: null }, parsed.course, db).courseId
})

afterAll(() => {
  for (const handle of extraHandles) handle.close()
  for (const extra of extraDirs) rmSync(extra, { recursive: true, force: true })
  sharedRaw.close()
  rmSync(dir, { recursive: true, force: true })
})

describe('learner journey', () => {
  it('lists the course on the catalog with 0% progress and a next lesson', () => {
    const [course] = listCourses({ workspaceId: null }, 'me', db)
    expect(course).toMatchObject({
      id: courseId,
      slug: 'sql-essentials',
      lhcf: true,
      certified: false,
    })
    expect(course!.progress).toEqual({ completed: 0, total: 4, fraction: 0 })
    expect(course!.nextLesson?.title).toBe('SELECT and FROM')
    expect(course!.track.title).toBe('Data')
  })

  it('builds the overview: modules, soft-locks from prerequisites, projects, exam, certificate status', () => {
    const o = getCourseOverview({ workspaceId: null }, courseId, 'me', db)!
    expect(o.modules.map((m) => m.lessons.length)).toEqual([2, 2])
    expect(o.course.outcomes).toHaveLength(3)
    // fresh learner: skills that require earlier skills are soft-locked
    expect(o.modules[0]!.lessons[0]!.locked).toBe(false)
    expect(o.modules[1]!.lessons[0]!.locked).toBe(true)
    expect(o.projects[0]!.stages).toHaveLength(2)
    expect(o.exam).toMatchObject({ questions: 3, passScore: 0.75, bestScore: null })
    expect(o.certificate.eligible).toBe(false)
    expect(o.certificate.missing).toEqual([
      'Complete 4 more lesson(s)',
      'Take the final exam',
      'Finish 2 project stage(s)',
    ])
  })

  it('opens a lesson with theory and its exercise cards, plus neighbours', () => {
    const first = getCourseOverview({ workspaceId: null }, courseId, 'me', db)!.modules[0]!
      .lessons[0]!
    const view = getLessonView({ workspaceId: null }, first.id, 'me', db)!
    expect(view.status).toBe('not_started')
    expect(view.exercises.map((e) => e.exercise.type)).toEqual(['parsons', 'typein'])
    expect(view.prevLessonId).toBeNull()
    expect(view.nextLessonId).not.toBeNull()
    expect(lessonIdForCard({ workspaceId: null }, view.exercises[0]!.cardId, db)).toBe(first.id)
  })

  it('tracks start, time, attempts and completion (XP flag only the first time)', () => {
    const id = getCourseOverview({ workspaceId: null }, courseId, 'me', db)!.modules[0]!.lessons[0]!
      .id
    startLesson({ workspaceId: null }, id, 'me', db)
    startLesson({ workspaceId: null }, id, 'me', db)
    recordLessonAttempt({ workspaceId: null }, id, true, 'me', db)
    recordLessonAttempt({ workspaceId: null }, id, false, 'me', db)
    expect(getLessonView({ workspaceId: null }, id, 'me', db)!.progress).toMatchObject({
      status: 'in_progress',
      // No study time is recorded any more (LMS-206 rule 1): the column keeps its default.
      timeSpentSec: 0,
      attempts: 2,
      correct: 1,
    })
    expect(completeLesson({ workspaceId: null }, id, 'me', { reflections: ['because'] }, db)).toBe(
      true,
    )
    expect(completeLesson({ workspaceId: null }, id, 'me', {}, db)).toBe(false)
    expect(db.select().from(lessons).where(eq(lessons.id, id)).get()!.completedAt).not.toBeNull()
    expect(listCourses({ workspaceId: null }, 'me', db)[0]!.progress.completed).toBe(1)
    reopenLesson({ workspaceId: null }, id, 'me', db)
    expect(getLessonView({ workspaceId: null }, id, 'me', db)!.status).toBe('in_progress')
    completeLesson({ workspaceId: null }, id, 'me', {}, db)
  })

  it('completes project stages when every checklist item is ticked', () => {
    const stage = getCourseOverview({ workspaceId: null }, courseId, 'me', db)!.projects[0]!
      .stages[0]!
    expect(
      setStageChecks({ workspaceId: null }, stage.id, 'me', [true, true, false], db)!.completedAt,
    ).toBeNull()
    expect(
      setStageChecks({ workspaceId: null }, stage.id, 'me', [true, true, true], db)!.completedAt,
    ).not.toBeNull()
  })

  it('does not count an exam score as the learner own until the attempt names the learner', async () => {
    const { db, courseId } = await freshCourse()
    const o = getCourseOverview({ workspaceId: null }, courseId, 'me', db)!
    for (const m of o.modules)
      for (const l of m.lessons) completeLesson({ workspaceId: null }, l.id, 'me', {}, db)
    for (const p of o.projects)
      for (const s of p.stages)
        setStageChecks(
          { workspaceId: null },
          s.id,
          'me',
          s.checklist.map(() => true),
          db,
        )
    // Lessons and projects are done and the course holds a passing attempt, yet nothing names a
    // learner on it, so the exam leg stays unmet. A deliberate regression: delayed beats wrong.
    expect(
      recordExamAttempt({ workspaceId: null }, courseId, [1, 1, 1], 0.75, {
        database: db,
        questionCount: 3,
      }).passed,
    ).toBe(true)
    const result = issueCertificate({ workspaceId: null }, courseId, 'me', db)
    expect(result.issued).toBeNull()
    expect(result.missing).toEqual(['Take the final exam'])
    // another learner who did none of the work gets nothing either
    expect(issueCertificate({ workspaceId: null }, courseId, 'someone-else', db).issued).toBeNull()
    expect(listCourses({ workspaceId: null }, 'me', db)[0]!.certified).toBe(false)
  })

  it('issues the certificate only when lessons, exam and projects are all done', async () => {
    const { db, courseId } = await freshCourse()
    const o = getCourseOverview({ workspaceId: null }, courseId, 'me', db)!
    expect(issueCertificate({ workspaceId: null }, courseId, 'me', db).issued).toBeNull()

    for (const m of o.modules)
      for (const l of m.lessons) completeLesson({ workspaceId: null }, l.id, 'me', {}, db)
    for (const p of o.projects)
      for (const s of p.stages)
        setStageChecks(
          { workspaceId: null },
          s.id,
          'me',
          s.checklist.map(() => true),
          db,
        )
    expect(
      recordExamAttempt({ workspaceId: null }, courseId, [1, 0, 0], 0.75, {
        database: db,
        questionCount: 3,
        learner: 'me',
      }),
    ).toMatchObject({ ok: true, passed: false })
    expect(issueCertificate({ workspaceId: null }, courseId, 'me', db).missing).toEqual([
      'Pass the final exam (75% needed)',
    ])
    expect(
      recordExamAttempt({ workspaceId: null }, courseId, [1, 1, 1], 0.75, {
        database: db,
        questionCount: 3,
        learner: 'me',
      }),
    ).toMatchObject({ ok: true, passed: true })

    const { issued } = issueCertificate({ workspaceId: null }, courseId, 'me', db)
    expect(issued?.code).toMatch(/^LH-/)
    expect(issued?.snapshot).toMatchObject({ title: 'SQL Essentials', examScore: 1 })
    // idempotent: same certificate on a second call
    expect(issueCertificate({ workspaceId: null }, courseId, 'me', db).issued?.code).toBe(
      issued?.code,
    )
    expect(listCourses({ workspaceId: null }, 'me', db)[0]!.certified).toBe(true)
  })
})
