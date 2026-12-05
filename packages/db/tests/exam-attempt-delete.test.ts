/**
 * Deleting an exam attempt (LMS-228). The learner deletes one attempt or all of them, the confirm
 * states the best score that would be lost, an issued certificate is left alone, and the delete can be
 * taken back for ten seconds. A delete marks the row, so the undo restores the same id and time.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Repo from '../src/repos/exam-attempts'
import type * as Schema from '../src/schema'
import type { recordExamAttempt as RecordAttempt } from '../src/repos/learning'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-delete-')), 'r.db')

const DAY = 86_400_000
const NOW = Date.parse('2026-09-01T10:00:00.000Z')
let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let record: typeof RecordAttempt
let courseId = 0

/** Record an attempt as learner-a; the question count is the length of what is graded. */
const rec = (courseId: number, results: number[], mark: number | null, learner = 'learner-a') =>
  record(courseId, results, mark, { database: db, learner, questionCount: results.length })

/** The attempts a learner can see, newest first, as the panel lists them. */
const view = (learner: string, at: number = NOW) => repo.getExamAttempts(courseId, at, db, learner)!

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
      spec: { finalExam: { passScore: 0.8, exercises: [{}, {}, {}] } } as never,
    })
    .returning()
    .all()[0]!.id
})

describe('deleting an exam attempt (LMS-228)', () => {
  it('states the best score a delete would lose before it happens', () => {
    rec(courseId, [0.4, 0.4, 0.4], 0.8)
    rec(courseId, [0.9, 0.9, 0.9], 0.8)
    const best = view('learner-a').attempts.find((a) => a.score > 0.85)!
    const found = repo.previewExamAttemptDeletion(courseId, best.id, db, 'learner-a')
    expect(found.ok).toBe(true)
    if (!found.ok) return
    expect(found.preview.bestBefore).toBeCloseTo(0.9)
    expect(found.preview.bestAfter).toBeCloseTo(0.4)
    expect(found.preview.losesBest).toBe(true)
    expect(found.preview.remaining).toBe(1)
    expect(found.preview.certificateIssued).toBe(false)
    expect(found.preview.deleting).toEqual([{ id: best.id, score: 0.9 }])
  })

  it('cannot name another learner’s attempt', () => {
    const theirs = view('learner-a').attempts[0]!
    expect(repo.previewExamAttemptDeletion(courseId, theirs.id, db, 'learner-b')).toEqual({
      ok: false,
      error: 'not_found',
    })
    expect(repo.deleteExamAttempts(courseId, theirs.id, 'learner-b', NOW, db)).toEqual({
      ok: false,
      error: 'not_found',
    })
  })

  it('hides a deleted attempt from the list, the best score and the retake count', () => {
    const best = view('learner-a').attempts.find((a) => a.score > 0.85)!
    const deleted = repo.deleteExamAttempts(courseId, best.id, 'learner-a', NOW, db)
    expect(deleted.ok).toBe(true)
    if (!deleted.ok) return
    expect(deleted.undoUntil).toBe(NOW + repo.UNDO_WINDOW_MS)
    const after = view('learner-a')
    expect(after.attempts).toHaveLength(1)
    expect(after.attempts[0]!.score).toBeCloseTo(0.4)
    expect(after.attempts[0]!.label).toBe('best_and_latest')
  })

  it('takes the delete back inside the window, with the same id and time', () => {
    const row = view('learner-a').attempts[0]!
    const deleted = repo.deleteExamAttempts(courseId, row.id, 'learner-a', NOW, db)
    expect(deleted.ok).toBe(true)
    if (!deleted.ok) return
    expect(view('learner-a').attempts).toHaveLength(0)
    const undo = repo.undoDeleteExamAttempts(courseId, deleted.ids, 'learner-a', NOW + 3_000, db)
    expect(undo).toEqual({ ok: true, restored: 1 })
    const back = view('learner-a').attempts[0]!
    expect(back.id).toBe(row.id)
    expect(back.takenAt).toBe(row.takenAt)
    expect(back.score).toBe(row.score)
  })

  it('restores nothing once the ten seconds are gone', () => {
    const row = view('learner-a').attempts[0]!
    const deleted = repo.deleteExamAttempts(courseId, row.id, 'learner-a', NOW, db)
    expect(deleted.ok).toBe(true)
    if (!deleted.ok) return
    expect(
      repo.undoDeleteExamAttempts(courseId, deleted.ids, 'learner-a', NOW + 11_000, db),
    ).toEqual({ ok: false, error: 'window_passed' })
    expect(view('learner-a').attempts).toHaveLength(0)
  })

  it('deletes every attempt of the course and brings them all back', () => {
    rec(courseId, [1, 1, 1], 0.8)
    rec(courseId, [0, 0, 0], 0.8)
    expect(view('learner-a').attempts).toHaveLength(2)
    const all = repo.deleteExamAttempts(courseId, null, 'learner-a', NOW, db)
    expect(all.ok).toBe(true)
    if (!all.ok) return
    expect(all.ids).toHaveLength(2)
    expect(view('learner-a').attempts).toHaveLength(0)
    expect(repo.undoDeleteExamAttempts(courseId, all.ids, 'learner-a', NOW + 1_000, db)).toEqual({
      ok: true,
      restored: 2,
    })
    expect(view('learner-a').attempts).toHaveLength(2)
  })

  it('leaves an issued certificate alone and says so in the preview', () => {
    db.insert(schema.certificates)
      .values({
        courseId,
        code: 'CERT-1',
        issuedAt: new Date(NOW - DAY).toISOString(),
        snapshot: { examScore: 0.9 },
        state: 'issued',
        userId: 'learner-a',
      })
      .run()
    const row = view('learner-a').attempts[0]!
    const found = repo.previewExamAttemptDeletion(courseId, row.id, db, 'learner-a')
    expect(found.ok && found.preview.certificateIssued).toBe(true)
    const deleted = repo.deleteExamAttempts(courseId, row.id, 'learner-a', NOW, db)
    expect(deleted.ok).toBe(true)
    const certificates = db.select().from(schema.certificates).all()
    expect(certificates).toHaveLength(1)
    expect(certificates[0]!.state).toBe('issued')
  })
})
