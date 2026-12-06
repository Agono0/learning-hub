/**
 * The review shows the learner's own answers (LMS-226 rule 3). The attempt keeps what was answered
 * beside the score; a row written before migration 724 has none and reviews as it always did.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-answers-')), 'r.db')

const NOW = Date.now()
let db: import('../src/index').LearningHubDB
let courseId = 0
let repo: typeof import('../src/repos/exam-attempts')
let record: typeof import('../src/repos/learning').recordExamAttempt
let schema: typeof import('../src/schema')

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/exam-attempts')
  record = (await import('../src/repos/learning')).recordExamAttempt
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({
      trackId: track.id,
      title: 'Drawing',
      spec: { finalExam: { passScore: 0.8, exercises: [{}, {}] } } as never,
    })
    .returning()
    .all()[0]!.id
})

describe('exam attempt answers (LMS-226 rule 3)', () => {
  it('shows what the learner answered on each review line', () => {
    const r = record(courseId, [1, 0], 0.8, {
      database: db,
      learner: 'a',
      questionCount: 2,
      answers: ['b', { text: 'my own words' }],
    })
    expect(r.ok).toBe(true)
    const id = repo.getExamAttempts(courseId, NOW, db, 'a')!.attempts[0]!.id
    const rev = repo.reviewExamAttempt(courseId, id, NOW, db, 'a')
    expect(rev.ok).toBe(true)
    if (!rev.ok) return
    expect(rev.lines.map((l) => l.answer)).toEqual(['b', { text: 'my own words' }])
  })

  it('shows null, not a guess, on an attempt that kept no answers', () => {
    record(courseId, [0, 0], 0.8, { database: db, learner: 'b', questionCount: 2 })
    const id = repo.getExamAttempts(courseId, NOW, db, 'b')!.attempts[0]!.id
    const rev = repo.reviewExamAttempt(courseId, id, NOW, db, 'b')
    if (!rev.ok) throw new Error('review failed')
    expect(rev.lines.map((l) => l.answer)).toEqual([null, null])
  })

  it('does not put the answers in the attempt list', () => {
    const list = repo.getExamAttempts(courseId, NOW, db, 'a')!
    expect(JSON.stringify(list)).not.toContain('my own words')
  })
})
