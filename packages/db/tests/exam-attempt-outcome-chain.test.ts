/**
 * An exam attempt is the learner's record, so its chain row is keyed to the learner (migration 767,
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
let E: typeof import('../src/repos/exam-attempts')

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
  E = await import('../src/repos/exam-attempts')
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
    const res = L.recordExamAttempt({ workspaceId: null }, c, [1, 0.5], 0.6, {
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
    L.recordExamAttempt({ workspaceId: null }, c, [1], 0.6, {
      database: db,
      questionCount: 1,
      learner,
    })
    L.recordExamAttempt({ workspaceId: null }, c, [0], 0.6, {
      database: db,
      questionCount: 1,
      learner,
    })
    const rows = chainOf(learner).filter((r) => r.target === String(c))
    expect(rows).toHaveLength(2)
    expect(rows[1]!.newValue).toMatchObject({ score: 0, passed: false })
    expect(rows[1]!.prevHash).not.toBe(rows[0]!.prevHash)
  })

  it('stores an attempt with no learner and writes no row, and writes nothing for a refusal', () => {
    const c = course('Anonymous')
    const before = db.select().from(S.workspaceAuditLog).all().length
    const anonymous = L.recordExamAttempt({ workspaceId: null }, c, [1], 0.6, {
      database: db,
      questionCount: 1,
    })
    expect(anonymous.ok).toBe(true)
    // The attempt is stored: the missing row is a missing key, not a missing attempt.
    expect(
      db.select().from(S.courseExamAttempts).where(eq(S.courseExamAttempts.courseId, c)).all(),
    ).toHaveLength(1)
    // A results array that does not match the question count is refused before anything is written.
    const refused = L.recordExamAttempt({ workspaceId: null }, c, [1, 1], 0.6, {
      database: db,
      questionCount: 1,
      learner,
    })
    expect(refused.ok).toBe(false)
    expect(db.select().from(S.workspaceAuditLog).all().length).toBe(before)
  })
})

/**
 * The other writes on the same route: the retake rules are course policy and go on the course chain,
 * and deleting an attempt or taking that delete back are changes to a learner's record and go on the
 * learner's chain. Both are what the chain is for: a record that disappears, or reappears, with no
 * row leaves a dispute with nothing to read.
 */
describe('the retake rules and the delete on their chains', () => {
  const chainOf = (who: string) =>
    db
      .select()
      .from(S.workspaceAuditLog)
      .where(eq(S.workspaceAuditLog.scopeKey, who))
      .orderBy(S.workspaceAuditLog.id)
      .all()

  it('records a retake rule change on the course chain, with both sides', () => {
    const c = course('Retakes')
    E.setRetakeRules(c, { cooldownMinutes: 30, maxAttempts: 3 }, 'staff', 1000, db)
    E.setRetakeRules(c, { cooldownMinutes: 10, maxAttempts: null }, 'staff', 2000, db)
    const rows = chainOf(String(c))
    expect(rows.map((r) => r.action)).toEqual([
      'course.retake_rules.changed',
      'course.retake_rules.changed',
    ])
    expect(rows[0]).toMatchObject({
      scope: 'content',
      workspaceId: null,
      actor: 'staff',
      target: String(c),
      targetTitle: 'Retakes',
    })
    expect(rows[0]!.oldValue).toEqual({ cooldownMinutes: null, maxAttempts: null })
    expect(rows[0]!.newValue).toEqual({ cooldownMinutes: 30, maxAttempts: 3 })
    expect(rows[1]!.oldValue).toEqual({ cooldownMinutes: 30, maxAttempts: 3 })
    expect(rows[1]!.newValue).toEqual({ cooldownMinutes: 10, maxAttempts: null })
  })

  it('records a delete and its undo on the learner chain', () => {
    const c = course('Deleting')
    L.recordExamAttempt({ workspaceId: null }, c, [1], 0.6, {
      database: db,
      questionCount: 1,
      learner,
    })
    const del = E.deleteExamAttempts(c, null, learner, 5000, db)
    if (!del.ok) throw new Error('expected the delete to go through')
    const undo = E.undoDeleteExamAttempts(c, del.ids, learner, 6000, db)
    expect(undo).toEqual({ ok: true, restored: 1 })
    const rows = chainOf(learner).filter((r) => r.target === String(c))
    expect(rows.map((r) => r.action)).toEqual([
      'exam_attempt.recorded',
      'exam_attempt.deleted',
      'exam_attempt.delete_undone',
    ])
    expect(rows[1]).toMatchObject({ scope: 'principal', workspaceId: null, actor: learner })
    expect(rows[1]!.newValue).toMatchObject({ attemptIds: del.ids })
    expect(rows[2]!.newValue).toMatchObject({ restored: 1 })
  })

  it('writes no row when the delete names no learner', () => {
    const c = course('Unattributed')
    L.recordExamAttempt({ workspaceId: null }, c, [1], 0.6, { database: db, questionCount: 1 })
    const before = db.select().from(S.workspaceAuditLog).all().length
    const del = E.deleteExamAttempts(c, null, null, 5000, db)
    expect(del.ok).toBe(true)
    expect(db.select().from(S.workspaceAuditLog).all().length).toBe(before)
  })
})
