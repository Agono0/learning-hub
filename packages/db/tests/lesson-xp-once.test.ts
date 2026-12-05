/**
 * Lesson XP is awarded once per learner per lesson, not once per installation and not once per reopen.
 *
 * `completeLesson` used to read "first completion" from `lessons.completedAt`, the per-lesson mirror,
 * which `reopenLesson` clears. That made complete, reopen, complete award again, and it told the second
 * learner on a course they had earned nothing.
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
  reopenLesson,
} from '../src/repos'

let dir: string
let db: LearningHubDB
let courseId: number

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'lh-lesson-xp-'))
  db = await initDb({ path: join(dir, 'test.db') })
  const file = resolve(__dirname, '../../../curricula/examples/sql-essentials.yaml')
  const parsed = parseCurriculum(readFileSync(file, 'utf8'), { filename: file })
  if (!parsed.ok) throw new Error('fixture invalid')
  courseId = importCurriculum(parsed.course, db).courseId
})

afterAll(() => {
  getRawDb().close()
  rmSync(dir, { recursive: true, force: true })
})

const firstLesson = () => getCourseOverview(courseId, 'me', db)!.modules[0]!.lessons[0]!.id

describe('lesson XP', () => {
  it('is awarded on the learner’s first completion only', () => {
    const id = firstLesson()
    expect(completeLesson(id, 'me', {}, db)).toBe(true)
    expect(completeLesson(id, 'me', {}, db)).toBe(false)
  })

  it('is not re-awarded after a reopen', () => {
    const id = firstLesson()
    reopenLesson(id, 'me', db)
    expect(getLessonView(id, 'me', db)!.status).toBe('in_progress')
    expect(completeLesson(id, 'me', {}, db)).toBe(false)
  })

  it('is awarded to a second learner on the same lesson', () => {
    const id = firstLesson()
    expect(completeLesson(id, 'someone-else', {}, db)).toBe(true)
  })

  it('keeps the first-completion stamp through a reopen', () => {
    const id = firstLesson()
    const stamp = getLessonView(id, 'me', db)!.progress!.completedAt
    expect(stamp).not.toBeNull()
    reopenLesson(id, 'me', db)
    expect(getLessonView(id, 'me', db)!.progress!.completedAt).toBe(stamp)
  })
})
