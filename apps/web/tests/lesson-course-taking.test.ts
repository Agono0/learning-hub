/**
 * The lesson page's course-taking data: where the learner stands in the course (the lesson track
 * and the course progress), what comes next (the neighbouring lesson titles), and the final exam
 * entry (its figures from the course spec and the course's attempts). The page reads exactly what
 * the lesson route sends (apps/web/src/server/handlers/curriculum/lessons/[id]/route.ts).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { rows } from './helpers/exercise-rows'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-course-taking-')), 'c.db')

let lessonRoute: typeof import('@/server/handlers/curriculum/lessons/[id]/route')
let owner: TestOwner
let withExam = { courseId: 0, first: 0, middle: 0, last: 0 }
let withoutExam = { lessonId: 0 }

type LessonPayload = {
  position: { index: number; total: number }
  courseProgress: { completed: number; total: number; fraction: number }
  track: { id: number; title: string; status: string; current: boolean }[]
  neighbours: { prev: { id: number; title: string } | null; next: { id: number; title: string } | null }
  prevLessonId: number | null
  nextLessonId: number | null
  exam: {
    questions: number
    passScore: number
    minutes: number | null
    attempts: number
    bestScore: number | null
  } | null
}

const get = async (lessonId: number): Promise<LessonPayload> => {
  const res = await lessonRoute.GET(owner.request(`/api/curriculum/lessons/${lessonId}`), {
    params: Promise.resolve({ id: String(lessonId) }),
  } as never)
  return (await res.json()) as LessonPayload
}

beforeAll(async () => {
  owner = await makeTestOwner()
  lessonRoute = await import('@/server/handlers/curriculum/lessons/[id]/route')
  const {
    db,
    tracks,
    courses,
    units,
    lessons,
    enrollments,
    lessonProgress,
    courseExamAttempts,
  } = await import('@learning-hub/db')
  const track = db.insert(tracks).values({ title: 'T' }).returning().all()[0]!
  const exercises = Object.values(rows).slice(0, 2)
  const stamp = Date.UTC(2026, 11, 1)

  const makeCourse = (title: string, spec: unknown) => {
    const courseId = db
      .insert(courses)
      .values({ trackId: track.id, title, language: 'en', publishedAt: stamp, spec } as never)
      .returning()
      .all()[0]!.id
    const unit = db.insert(units).values({ courseId, title: 'U' }).returning().all()[0]!
    const add = (title: string, order: number) =>
      db
        .insert(lessons)
        .values({
          unitId: unit.id,
          title,
          type: 'concept',
          order,
          content: { cardIds: [] },
        } as never)
        .returning()
        .all()[0]!.id
    return { courseId, first: add('First', 0), middle: add('Second', 1), last: add('Third', 2) }
  }

  const exam = makeCourse('Exam course', {
    finalExam: { exercises, passScore: 0.8, minutes: 20 },
  })
  withExam = { courseId: exam.courseId, first: exam.first, middle: exam.middle, last: exam.last }
  withoutExam = { lessonId: makeCourse('Plain course', null).middle }

  db.insert(enrollments)
    .values({
      courseId: exam.courseId,
      userId: owner.actorId,
      state: 'active',
      enrolledAt: stamp,
    })
    .run()
  db.insert(lessonProgress)
    .values({
      userId: owner.actorId,
      lessonId: exam.first,
      status: 'completed',
      startedAt: new Date(stamp).toISOString(),
      completedAt: new Date(stamp).toISOString(),
      updatedAt: new Date(stamp).toISOString(),
    } as never)
    .run()
  db.insert(courseExamAttempts)
    .values({
      courseId: exam.courseId,
      score: 0.6,
      passed: false,
      results: [],
      takenAt: new Date(stamp).toISOString(),
      learnerId: owner.actorId,
    })
    .run()
})

describe('the lesson page knows where the learner is in the course', () => {
  it('gives the position, the course progress and the lesson track', async () => {
    const view = await get(withExam.middle)
    expect(view.position).toEqual({ index: 2, total: 3 })
    expect(view.courseProgress).toEqual({ completed: 1, total: 3, fraction: 1 / 3 })
    expect(view.track.map((s) => s.title)).toEqual(['First', 'Second', 'Third'])
    expect(view.track.map((s) => s.status)).toEqual(['completed', 'not_started', 'not_started'])
    expect(view.track.map((s) => s.current)).toEqual([false, true, false])
  })

  it('names the neighbouring lessons, and has no next one after the last lesson', async () => {
    const middle = await get(withExam.middle)
    expect(middle.neighbours.prev?.title).toBe('First')
    expect(middle.neighbours.next?.title).toBe('Third')
    expect(middle.prevLessonId).toBe(withExam.first)
    expect(middle.nextLessonId).toBe(withExam.last)

    const last = await get(withExam.last)
    expect(last.neighbours.next).toBeNull()
    expect(last.nextLessonId).toBeNull()
  })

  it('keeps a lesson of the course that has no exam working without an exam block', async () => {
    const view = await get(withoutExam.lessonId)
    expect(view.exam).toBeNull()
    // the plain course is cut with three lessons by the same helper, so its total is three
    expect(view.courseProgress).toEqual({ completed: 0, total: 3, fraction: 0 })
  })
})

describe('the lesson page offers the final exam', () => {
  it('summarises the exam from the course spec and its attempts', async () => {
    const view = await get(withExam.middle)
    expect(view.exam).toEqual({
      questions: 2,
      passScore: 0.8,
      minutes: 20,
      attempts: 1,
      bestScore: 0.6,
    })
  })

  it("leaves another learner's attempt out of the figures", async () => {
    const { db, courseExamAttempts } = await import('@learning-hub/db')
    db.insert(courseExamAttempts)
      .values({
        courseId: withExam.courseId,
        score: 1,
        passed: true,
        results: [],
        takenAt: new Date(Date.UTC(2026, 11, 2)).toISOString(),
        learnerId: 'someone-else',
      })
      .run()
    const view = await get(withExam.middle)
    // the other learner's perfect score would make this learner look eligible for a certificate
    expect(view.exam).toMatchObject({ attempts: 1, bestScore: 0.6 })
  })

  it('shows the same exam block on every lesson of the course', async () => {
    const first = await get(withExam.first)
    const last = await get(withExam.last)
    expect(first.exam).toEqual(last.exam)
  })
})
