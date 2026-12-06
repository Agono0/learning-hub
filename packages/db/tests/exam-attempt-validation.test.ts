/**
 * The exam write path validates the attempt (LMS-223). `validateAttempt` was implemented and tested in
 * core, and nothing called it: `recordExamAttempt` averaged whatever it was handed, so a second caller
 * — a backfill, a repair script — could store a score above 1 and corrupt every average and best read
 * after it. The check now lives in the write path, so no caller can skip it, and a refusal stores
 * nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Schema from '../src/schema'
import type { recordExamAttempt as RecordAttempt } from '../src/repos/learning'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-validate-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let record: typeof RecordAttempt
let courseId = 0

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  record = (await import('../src/repos/learning')).recordExamAttempt
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({
      trackId: track.id,
      title: 'Drawing',
      spec: { finalExam: { passScore: 0.8, exercises: [{}, {}, {}] } } as never,
    })
    .returning()
    .all()[0]!.id
})

const stored = () => db.select().from(schema.courseExamAttempts).all().length

describe('the write path validates the attempt (LMS-223)', () => {
  it('refuses a score above 1 and stores nothing', () => {
    const before = stored()
    // The mean of the array is the score, so a 1.5 is refused as a score first; the array check below
    // is the one that catches a bad element inside a well-averaged attempt.
    const refused = record(courseId, [1.5], 0.8, { database: db, questionCount: 1 })
    expect(refused).toEqual({ ok: false, error: { code: 'score_out_of_range' } })
    expect(stored()).toBe(before)
  })

  it('refuses a results array that is not the question count', () => {
    const before = stored()
    const refused = record(courseId, [1, 0], 0.8, { database: db, questionCount: 3 })
    expect(refused).toEqual({ ok: false, error: { code: 'results_length', expected: 3, got: 2 } })
    expect(stored()).toBe(before)
  })

  it('refuses a negative result', () => {
    expect(record(courseId, [1, -0.5, 1], 0.8, { database: db, questionCount: 3 })).toEqual({
      ok: false,
      error: { code: 'result_out_of_range', index: 1 },
    })
  })

  it('stores a well formed attempt and says so', () => {
    const before = stored()
    const storedAttempt = record(courseId, [1, 0.9, 0.9], 0.8, { database: db, questionCount: 3 })
    expect(storedAttempt).toMatchObject({ ok: true, passed: true })
    expect(stored()).toBe(before + 1)
  })
})
