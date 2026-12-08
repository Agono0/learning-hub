/**
 * An exam attempt is the learner's record, so its chain row is keyed to the learner (migration 766,
 * scope `principal`) rather than to the course or a workspace. Three properties, one per case: an
 * attempt that names a learner leaves one row carrying the outcome; a second attempt chains onto the
 * first; and an attempt with no learner leaves no row, because there is no principal to key it to -
 * while the attempt itself is still stored, so the missing row never becomes a missing attempt.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-attempt-chain-')), 'r.db')

let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let L: typeof import('../src/repos/learning')

const learner = 'learner-1'

function course(title: string) {
  const track = db
    .insert(S.tracks)
    .values({ title: `T ${title}` })
    .returning()
    .all()[0]!
  return db.insert(S.courses).values({ trackId: track.id, title }).returning().all()[0]!.id
}

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  L = await import('../src/repos/learning')
})

describe('an exam attempt on the learner chain', () => {
  const chainOf = (who: string) =>
    db
      .select()
      .from(S.workspaceAuditLog)
      .where(eq(S.workspaceAuditLog.scopeKey, who))
      .orderBy(S.workspaceAuditLog.id)
      .all()

  it('records the outcome, keyed to the learner who sat it', () => {
    const c = course('Exam')
    const res = L.recordExamAttempt(c, [1, 0.5], 0.6, {
      database: db,
      questionCount: 2,
      learner,
    })
    expect(res).toMatchObject({ ok: true, score: 0.75, passed: true })
    const rows = chainOf(learner)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      scope: 'principal',
      workspaceId: null,
      actor: learner,
      action: 'exam_attempt.recorded',
      target: String(c),
      targetTitle: 'Exam',
    })
    // An attempt is appended, never amended, so there is no before side.
    expect(rows[0]!.oldValue).toBeNull()
    expect(rows[0]!.newValue).toMatchObject({
      score: 0.75,
      passed: true,
      passScore: 0.6,
      questionCount: 2,
    })
  })

  it('chains a second attempt onto the first', () => {
    const c = course('Retake')
    L.recordExamAttempt(c, [1], 0.6, { database: db, questionCount: 1, learner })
    L.recordExamAttempt(c, [0], 0.6, { database: db, questionCount: 1, learner })
    const rows = chainOf(learner).filter((r) => r.target === String(c))
    expect(rows).toHaveLength(2)
    expect(rows[1]!.newValue).toMatchObject({ score: 0, passed: false })
    expect(rows[1]!.prevHash).not.toBe(rows[0]!.prevHash)
  })

  it('stores an attempt with no learner and writes no row, and writes nothing for a refusal', () => {
    const c = course('Anonymous')
    const before = db.select().from(S.workspaceAuditLog).all().length
    const anonymous = L.recordExamAttempt(c, [1], 0.6, { database: db, questionCount: 1 })
    expect(anonymous.ok).toBe(true)
    // The attempt is stored: the missing row is a missing key, not a missing attempt.
    expect(
      db.select().from(S.courseExamAttempts).where(eq(S.courseExamAttempts.courseId, c)).all(),
    ).toHaveLength(1)
    // A results array that does not match the question count is refused before anything is written.
    const refused = L.recordExamAttempt(c, [1, 1], 0.6, {
      database: db,
      questionCount: 1,
      learner,
    })
    expect(refused.ok).toBe(false)
    expect(db.select().from(S.workspaceAuditLog).all().length).toBe(before)
  })
})
