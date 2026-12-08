/**
 * A learner's own work on a lesson: where the lesson sits in the course, and the reflection answers
 * they wrote being on the server before they press "Mark lesson complete".
 *
 * The answers used to reach the server only from the completion mutation, so leaving the page by
 * "Next lesson" dropped them with nothing said.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseCurriculum } from '@learning-hub/core/curriculum'
import { initDb, getRawDb, type LearningHubDB } from '../src/index'
import {
  completeLesson,
  getCourseOverview,
  getLessonView,
  importCurriculum,
  saveLessonReflections,
} from '../src/repos'

let dir: string
let db: LearningHubDB
let courseId: number

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'lh-lesson-work-'))
  db = await initDb({ path: join(dir, 'test.db') })
  const file = resolve(__dirname, '../../../curricula/examples/sql-essentials.yaml')
  const parsed = parseCurriculum(readFileSync(file, 'utf8'), { filename: file })
  if (!parsed.ok) throw new Error('fixture invalid')
  courseId = importCurriculum({ workspaceId: null }, parsed.course, db).courseId
})

afterAll(() => {
  getRawDb().close()
  rmSync(dir, { recursive: true, force: true })
})

const lessonsOf = () =>
  getCourseOverview({ workspaceId: null }, courseId, 'me', db)!.modules.flatMap((m) => m.lessons)

describe('lesson position', () => {
  it('says where the lesson sits in the course', () => {
    const lessons = lessonsOf()
    expect(getLessonView({ workspaceId: null }, lessons[0]!.id, 'me', db)!.position).toEqual({
      index: 1,
      total: 4,
    })
    expect(getLessonView({ workspaceId: null }, lessons[1]!.id, 'me', db)!.position).toEqual({
      index: 2,
      total: 4,
    })
    expect(getLessonView({ workspaceId: null }, lessons[3]!.id, 'me', db)!.position).toEqual({
      index: 4,
      total: 4,
    })
  })
})

describe('reflection answers', () => {
  it('are stored without completing the lesson', () => {
    const id = lessonsOf()[1]!.id
    saveLessonReflections({ workspaceId: null }, id, 'me', ['because the order matters'], db)
    const view = getLessonView({ workspaceId: null }, id, 'me', db)!
    expect(view.progress!.reflections).toEqual(['because the order matters'])
    expect(view.status).toBe('in_progress')
    expect(view.progress!.completedAt).toBeNull()
  })

  it('create the progress row for a lesson the learner never started', () => {
    const id = lessonsOf()[2]!.id
    saveLessonReflections({ workspaceId: null }, id, 'me', ['typed before pressing start'], db)
    const view = getLessonView({ workspaceId: null }, id, 'me', db)!
    expect(view.progress!.reflections).toEqual(['typed before pressing start'])
    expect(view.status).toBe('in_progress')
  })

  it('survive completion that does not send them again', () => {
    const id = lessonsOf()[2]!.id
    completeLesson({ workspaceId: null }, id, 'me', {}, db)
    expect(getLessonView({ workspaceId: null }, id, 'me', db)!.progress!.reflections).toEqual([
      'typed before pressing start',
    ])
  })

  it('are replaced by a later save rather than appended to', () => {
    const id = lessonsOf()[1]!.id
    saveLessonReflections({ workspaceId: null }, id, 'me', ['second thought'], db)
    expect(getLessonView({ workspaceId: null }, id, 'me', db)!.progress!.reflections).toEqual([
      'second thought',
    ])
  })
})
