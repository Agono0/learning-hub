/** A course's own pass mark (LMS-027, LMS-225): override, audit, certificate count, no rewrite. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pm-')), 'r.db')

const staff = { id: 'staff', role: 'publisher' }
let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let R: typeof import('../src/repos')

function course(title: string, withExam = true) {
  const track = db
    .insert(S.tracks)
    .values({ title: `T ${title}` })
    .returning()
    .all()[0]!
  const spec = withExam ? { finalExam: { exercises: [], passScore: 0.8 } } : null
  return db
    .insert(S.courses)
    .values({ trackId: track.id, title, spec: spec as never })
    .returning()
    .all()[0]!.id
}

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  R = await import('../src/repos')
})

describe('pass mark', () => {
  it('uses the spec mark until the course sets its own, and goes back when it is cleared', () => {
    const c = course('Mark')
    expect(R.effectivePassMark(c, 0.8)).toBe(0.8)
    expect(R.setPassMark(c, 0.6, staff).ok).toBe(true)
    expect(R.effectivePassMark(c, 0.8)).toBe(0.6)
    expect(R.getPassMarkView(c)).toMatchObject({ specMark: 0.8, ownMark: 0.6, effective: 0.6 })
    expect(R.setPassMark(c, null, staff).ok).toBe(true)
    expect(R.effectivePassMark(c, 0.8)).toBe(0.8)
  })

  it('refuses 0, above 1, a course with no exam and an unknown course', () => {
    const c = course('Bad')
    expect(R.setPassMark(c, 0, staff)).toEqual({ ok: false, error: { code: 'bad_mark' } })
    expect(R.setPassMark(c, 1.01, staff)).toEqual({ ok: false, error: { code: 'bad_mark' } })
    expect(R.setPassMark(course('NoExam', false), 0.5, staff)).toEqual({
      ok: false,
      error: { code: 'no_exam' },
    })
    expect(R.setPassMark(99999, 0.5, staff)).toEqual({
      ok: false,
      error: { code: 'unknown_course' },
    })
  })

  it('accepts exactly 1 and turns percent into an exact fraction', () => {
    const c = course('One')
    expect(R.setPassMark(c, 1, staff).ok).toBe(true)
    expect(R.percentToFraction(72.5)).toBe(0.725)
    expect(R.percentToFraction(60)).toBe(0.6)
    expect(R.percentToFraction(33.33)).toBe(0.3333)
  })

  it('writes an audit row with both values and the certificate count, and changes no certificate or attempt', () => {
    const c = course('Audit')
    db.insert(S.certificates)
      .values({ courseId: c, code: 'PASS000001', issuedAt: 'x', snapshot: { examScore: 0.7 } })
      .run()
    db.insert(S.courseExamAttempts)
      .values({ courseId: c, score: 0.7, passed: false, results: [0.7], takenAt: 'x' })
      .run()
    const before = db.select().from(S.certificates).where(eq(S.certificates.courseId, c)).all()
    const res = R.setPassMark(c, 0.9, staff, 1000)
    expect(res).toEqual({ ok: true, value: { effective: 0.9, certificatesBelow: 1, issued: 1 } })
    const low = R.setPassMark(c, 0.5, staff, 2000)
    expect(low.ok && low.value.certificatesBelow).toBe(0)
    const view = R.getPassMarkView(c)!
    expect(view.history.map((h) => [h.before, h.after, h.certificatesBelow])).toEqual([
      [0.9, 0.5, 0],
      [0.8, 0.9, 1],
    ])
    expect(db.select().from(S.certificates).where(eq(S.certificates.courseId, c)).all()).toEqual(
      before,
    )
    // The stored result is not reinterpreted, and the attempts view shows the mark in force.
    expect(
      db.select().from(S.courseExamAttempts).where(eq(S.courseExamAttempts.courseId, c)).all()[0]!
        .passed,
    ).toBe(false)
    expect(R.getExamAttempts(c)!.passMark).toBe(0.5)
  })

  it('a score at the mark passes under the course own mark', () => {
    const c = course('At')
    R.setPassMark(c, 0.5, staff)
    const mark = R.effectivePassMark(c, 0.8)!
    expect(
      R.recordExamAttempt({ workspaceId: null }, c, [0.5], mark, {
        database: db,
        questionCount: 1,
      }),
    ).toMatchObject({
      ok: true,
      passed: true,
    })
    expect(
      R.recordExamAttempt({ workspaceId: null }, c, [0.4], mark, {
        database: db,
        questionCount: 1,
      }),
    ).toMatchObject({
      ok: true,
      passed: false,
    })
  })
})

/**
 * The pass mark is a decision about who passed, and it belongs to the course rather than to a
 * workspace, so it goes on the course's own chain (migration 767) with both marks on the row.
 */
describe('the pass mark on the course chain', () => {
  const chainOf = (courseId: number) =>
    db
      .select()
      .from(S.workspaceAuditLog)
      .where(eq(S.workspaceAuditLog.scopeKey, String(courseId)))
      .orderBy(S.workspaceAuditLog.id)
      .all()

  it('writes one row per change, keyed to the course, with the mark before and after', () => {
    const c = course('Chained')
    R.setPassMark(c, 0.6, staff)
    R.setPassMark(c, 0.7, staff)
    const rows = chainOf(c)
    expect(rows.map((r) => r.action)).toEqual([
      'course.pass_mark.changed',
      'course.pass_mark.changed',
    ])
    expect(rows[0]).toMatchObject({
      scope: 'content',
      workspaceId: null,
      actor: 'staff',
      target: String(c),
      targetTitle: 'Chained',
    })
    // The first row records the spec mark it replaced, the second the mark the first one set.
    expect(rows[0]!.oldValue).toEqual({ passMark: 0.8 })
    expect(rows[0]!.newValue).toMatchObject({ passMark: 0.6 })
    expect(rows[1]!.oldValue).toEqual({ passMark: 0.6 })
    expect(rows[1]!.newValue).toMatchObject({ passMark: 0.7 })
    // The second row links to the first, so a mark cannot be lifted out of the record on its own.
    expect(rows[1]!.prevHash).not.toBe(rows[0]!.prevHash)
  })

  it('writes nothing when the change is refused', () => {
    const c = course('Refused')
    const before = db.select().from(S.workspaceAuditLog).all().length
    expect(R.setPassMark(c, 1.5, staff).ok).toBe(false)
    expect(R.setPassMark(99_999, 0.5, staff).ok).toBe(false)
    expect(db.select().from(S.workspaceAuditLog).all().length).toBe(before)
  })
})
