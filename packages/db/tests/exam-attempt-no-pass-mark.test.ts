/**
 * A course with no pass mark stores no result (LMS-225 rule 7). The core rule was right and tested;
 * the column was NOT NULL and the write path compared the score to a default of 0.8 the course never
 * set, so a learner under it was told they failed an exam that never asked for a pass.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import type * as Repo from '../src/repos/exam-attempts'
import type * as Schema from '../src/schema'
import type { recordExamAttempt as RecordAttempt } from '../src/repos/learning'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-nomark-')), 'r.db')

const NOW = Date.parse('2026-08-01T10:00:00.000Z')
let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let record: typeof RecordAttempt
let noMarkId = 0
let withMarkId = 0

/** Record an attempt as learner-a; the question count is the length of what is graded. */
const rec = (courseId: number, results: number[], mark: number | null, learner = 'learner-a') =>
  record(courseId, results, mark, { database: db, learner, questionCount: results.length })

const stored = (courseId: number) =>
  db
    .select()
    .from(schema.courseExamAttempts)
    .where(eq(schema.courseExamAttempts.courseId, courseId))
    .all()

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/exam-attempts')
  record = (await import('../src/repos/learning')).recordExamAttempt
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  const make = (spec: unknown) =>
    db
      .insert(schema.courses)
      .values({
        trackId: track.id,
        title: 'Drawing',
        spec: spec as typeof schema.courses.$inferInsert.spec,
      })
      .returning()
      .all()[0]!.id
  // No pass mark: the exam exists and says nothing about passing.
  noMarkId = make({ finalExam: { exercises: [{}, {}, {}] } })
  withMarkId = make({ finalExam: { passScore: 0.8, exercises: [{}, {}, {}] } })
})

describe('a course with no pass mark', () => {
  it('stores no result rather than a fail against a default mark', () => {
    const result = rec(noMarkId, [0.5, 0.5, 0.5], null)
    expect(result).toMatchObject({ ok: true, score: 0.5, passed: null })
    const row = stored(noMarkId)[0]!
    expect(row.passed).toBeNull()
    // 0.5 is under the old 0.8 default, which is exactly the case that used to be stored as a fail.
    expect(row.score).toBe(0.5)
  })

  it('reports the mark as null and the attempt as no result, so the page shows a score only', () => {
    const view = repo.getExamAttempts(noMarkId, NOW, db, 'learner-a')!
    expect(view.passMark).toBeNull()
    expect(view.attempts).toHaveLength(1)
    expect(view.attempts[0]!.passed).toBeNull()
  })

  it('still stores a pass and a fail when the course states a mark', () => {
    expect(rec(withMarkId, [1, 1, 1], 0.8)).toMatchObject({ ok: true, passed: true })
    expect(rec(withMarkId, [0, 0, 0], 0.8)).toMatchObject({ ok: true, passed: false })
    const rows = stored(withMarkId)
    expect(rows.map((r) => r.passed)).toEqual([true, false])
    expect(repo.getExamAttempts(withMarkId, NOW, db, 'learner-a')!.passMark).toBe(0.8)
  })
})
