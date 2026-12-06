/**
 * Exam attempts belong to the learner who sat them (LMS-223, LMS-227). Before the learner column, one
 * learner's best score decided the next learner's certificate and their attempts used up the next
 * learner's retake limit. A row written before the column existed cannot be attributed, so it stays
 * visible to the learner it was recorded for.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Repo from '../src/repos/exam-attempts'
import type * as Schema from '../src/schema'
import type { recordExamAttempt as RecordAttempt } from '../src/repos/learning'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-learner-')), 'r.db')

const DAY = 86_400_000
const NOW = Date.parse('2026-07-01T10:00:00.000Z')
let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let record: typeof RecordAttempt
let courseId = 0

/** The view labels the best attempt rather than repeating it, so read the score off the label. */
const bestScore = (view: { attempts: { label: string | null; score: number }[] }) =>
  view.attempts.find((a) => a.label === 'best' || a.label === 'best_and_latest')?.score

/** Record an attempt as learner-a; the question count is the length of what is graded. */
const rec = (courseId: number, results: number[], mark: number | null, learner = 'learner-a') =>
  record(courseId, results, mark, { database: db, learner, questionCount: results.length })

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/exam-attempts')
  record = (await import('../src/repos/learning')).recordExamAttempt
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  const spec = {
    finalExam: { passScore: 0.8, exercises: [{}, {}, {}] },
  } as unknown as typeof schema.courses.$inferInsert.spec
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing', spec })
    .returning()
    .all()[0]!.id
})

describe('an attempt belongs to the learner who sat it (LMS-223)', () => {
  it('keeps one learner’s best score and count off another learner’s view', () => {
    rec(courseId, [1, 1, 1], 0.8, 'learner-a')
    rec(courseId, [0, 0, 0], 0.8, 'learner-b')

    const a = repo.getExamAttempts(courseId, NOW, db, 'learner-a')!
    const b = repo.getExamAttempts(courseId, NOW, db, 'learner-b')!
    expect(a.attempts).toHaveLength(1)
    expect(bestScore(a)).toBe(1)
    expect(b.attempts).toHaveLength(1)
    expect(bestScore(b)).toBe(0)
    // A staff read with no learner named is the whole course's, which is what the rules panel wants.
    const staff = repo.getExamAttempts(courseId, NOW, db)!
    expect(staff.attempts).toHaveLength(2)
  })

  it('counts the retake limit against the learner’s own attempts only', () => {
    db.insert(schema.courseExamSettings)
      .values({
        courseId,
        cooldownMinutes: null,
        maxAttempts: 1,
        updatedAt: NOW,
        updatedBy: 'author',
      })
      .run()
    // learner-a already used the single attempt; learner-c has used none.
    const a = repo.getExamAttempts(courseId, NOW, db, 'learner-a')!
    const c = repo.getExamAttempts(courseId, NOW, db, 'learner-c')!
    expect(a.retake.allowed).toBe(false)
    expect(c.retake.allowed).toBe(true)
  })

  it('does not let a learner read another learner’s review by attempt id', () => {
    const mine = repo.getExamAttempts(courseId, NOW, db, 'learner-b')!.attempts[0]!
    const other = repo.reviewExamAttempt(courseId, mine.id, NOW, db, 'learner-a')
    // not_found, not forbidden: the answer must not confirm that someone else sat the exam.
    expect(other).toEqual({ ok: false, error: 'not_found' })
    expect(repo.reviewExamAttempt(courseId, mine.id, NOW, db, 'learner-b').ok).toBe(true)
  })

  it('still shows a row written before the learner column, since it cannot be attributed', () => {
    // No learner: this is a row from a database that predates the column.
    db.insert(schema.courseExamAttempts)
      .values({
        courseId,
        score: 0.4,
        passed: false,
        results: [1, 0, 0],
        takenAt: new Date(NOW - DAY).toISOString(),
      })
      .run()
    const b = repo.getExamAttempts(courseId, NOW, db, 'learner-b')!
    expect(b.attempts).toHaveLength(2)
    // The limit of the fix, stated rather than hidden: a row with no learner is still shared, so it can
    // still move a learner's best. It stays visible because hiding it would erase the history of the
    // learner it was recorded for, and the sharing ends when no such rows are left.
    expect(bestScore(b)).toBe(0.4)
  })
})
