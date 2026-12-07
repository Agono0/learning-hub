/** Submission rows (LMS-091, LMS-092): the caps, the checksum, the late mark and the reference. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/submissions')
let A: typeof import('../src/repos/assignments')
let db: import('../src/index').LearningHubDB
let courseId = 0
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DUE = Date.UTC(2026, 11, 1, 10, 0)

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sub-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/submissions')
  A = await import('../src/repos/assignments')
  const S = await import('../src/schema')
  db.delete(S.submissions).run()
  db.delete(S.assignments).run()
  db.delete(S.courses).run()
  db.delete(S.tracks).run()
  const track = db
    .insert(S.tracks)
    .values({ title: 'History' })
    .returning({ id: S.tracks.id })
    .all()[0]!
  courseId = db
    .insert(S.courses)
    .values({ trackId: track.id, title: 'Modern' })
    .returning({ id: S.courses.id })
    .all()[0]!.id
  // Handing work in belongs to the course's learners: every id this suite hands work in as is
  // enrolled here, so the suite stays about the caps and the receipt, not about the guard.
  for (const userId of ['u1', 'u2']) {
    db.insert(S.enrollments).values({ courseId, userId, state: 'active', enrolledAt: NOW }).run()
  }
})

const published = (over: Record<string, unknown> = {}) =>
  (
    A.createAssignment(
      {
        courseId,
        title: 'Source analysis',
        dueAt: DUE,
        zone: 'Africa/Cairo',
        pointsMax: 20,
        state: 'published',
        ...over,
      },
      NOW,
      db,
    ) as { id: number }
  ).id

describe('handing work in', () => {
  it('stores a checksum, a reference and the time, and marks a late arrival', () => {
    const id = published()
    const res = R.createSubmission({ assignmentId: id, userId: 'u1', text: 'My essay' }, NOW, db)
    expect(res.ok).toBe(true)
    const first = (res as { submission: { reference: string; late: boolean; checksum: string } })
      .submission
    expect(first.late).toBe(false)
    expect(first.reference).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    expect(first.checksum).toHaveLength(64)
    const late = R.createSubmission(
      { assignmentId: id, userId: 'u2', text: 'Later' },
      DUE + 60_000,
      db,
    )
    expect((late as { submission: { late: boolean } }).submission.late).toBe(true)
    expect(R.countAssignmentSubmissions(id, db)).toBe(2)
  })

  it('refuses an empty draft, a long text and a draft assignment', () => {
    const id = published()
    expect(R.createSubmission({ assignmentId: id, userId: 'u1' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'empty' },
    })
    expect(
      R.createSubmission({ assignmentId: id, userId: 'u1', text: 'x'.repeat(20_001) }, NOW, db),
    ).toMatchObject({ ok: false, error: { code: 'too_long' } })
    const draft = A.createAssignment({ courseId, title: 'Hidden' }, NOW, db) as { id: number }
    expect(
      R.createSubmission({ assignmentId: draft.id, userId: 'u1', text: 'x' }, NOW, db),
    ).toEqual({ ok: false, error: { code: 'not_found' } })
  })
})

describe('the receipt', () => {
  it('is found by its reference, shows the facts and the late mark to a teacher', () => {
    const id = published()
    R.createSubmission(
      {
        assignmentId: id,
        userId: 'u1',
        text: 'Answer',
        files: [{ name: 'notes.pdf', bytes: 1200 }],
      },
      DUE + 60_000,
      db,
    )
    const latest = R.latestSubmission(id, 'u1', db)!
    const receipt = R.submissionByReference(latest.reference, db)!
    expect(receipt.assignmentTitle).toBe('Source analysis')
    expect(receipt.late).toBe(true)
    expect(R.receiptFor(receipt)).toContain(latest.reference)
    expect(R.receiptFor(receipt)).toContain('notes.pdf')
    expect(R.submissionByReference('ZZZZ-ZZZZ', db)).toBeNull()
    expect(R.listAssignmentSubmissions(id, db)).toHaveLength(1)
  })

  it('gives each submission its own reference that carries no ids', () => {
    const id = published()
    const a = R.createSubmission({ assignmentId: id, userId: 'u1', text: 'one' }, NOW, db)
    const b = R.createSubmission({ assignmentId: id, userId: 'u2', text: 'two' }, NOW, db)
    const refA = (a as { submission: { reference: string } }).submission.reference
    const refB = (b as { submission: { reference: string } }).submission.reference
    expect(refA).not.toBe(refB)
    expect(refA).toHaveLength(9)
    expect(refA).not.toContain('u1')
    expect(refA).not.toContain('u2')
  })
})

describe('versions and the late policy', () => {
  it('keeps each submission as its own version and refuses past the limit', () => {
    const id = published()
    const first = R.createSubmission({ assignmentId: id, userId: 'u1', text: 'one' }, NOW, db)
    expect((first as { submission: { versionNo: number } }).submission.versionNo).toBe(1)
    const second = R.createSubmission({ assignmentId: id, userId: 'u1', text: 'two' }, NOW + 1, db)
    expect((second as { submission: { versionNo: number } }).submission.versionNo).toBe(2)
    expect(R.versionsOf(id, 'u1', db)).toHaveLength(2)
    expect(
      R.createSubmission({ assignmentId: id, userId: 'u1', text: 'three' }, NOW + 2, db),
    ).toEqual({
      ok: false,
      error: { code: 'limit_reached' },
    })
  })

  it('grades a stated version, and needs a reopen before another submission', () => {
    const id = published()
    const first = R.createSubmission({ assignmentId: id, userId: 'u1', text: 'one' }, NOW, db)
    const second = R.createSubmission({ assignmentId: id, userId: 'u1', text: 'two' }, NOW + 1, db)
    const firstId = (first as { submission: { id: number } }).submission.id
    expect(R.markGradedVersion({ assignmentId: id, submissionId: firstId }, NOW + 2, db)).toEqual({
      ok: true,
      versionNo: 1,
    })
    expect(R.versionsOf(id, 'u1', db).find((v) => v.graded)!.versionNo).toBe(1)
    expect(
      R.createSubmission({ assignmentId: id, userId: 'u1', text: 'three' }, NOW + 3, db),
    ).toEqual({
      ok: false,
      error: { code: 'grade_closed' },
    })
    expect(R.reopenAssignment(id, 'teacher', NOW + 4, db)).toEqual({ ok: true })
    const after = R.createSubmission({ assignmentId: id, userId: 'u1', text: 'three' }, NOW + 5, db)
    expect(after.ok).toBe(true)
    expect((second as { submission: { id: number } }).submission.id).toBeLessThan(
      (after as { submission: { id: number } }).submission.id,
    )
  })

  it('applies the course policy: a deduction with arithmetic, a cut off, feedback only', () => {
    const id = published()
    expect(R.setLatePolicy(courseId, { kind: 'deduct_per_day', deductionPerDay: 2 }, db)).toEqual({
      ok: true,
    })
    const deducted = R.createSubmission(
      { assignmentId: id, userId: 'u1', text: 'late' },
      DUE + 2 * 86_400_000,
      db,
    )
    expect((deducted as { late: { deduction: number; pointsAfter: number } }).late).toMatchObject({
      deduction: 4,
      pointsAfter: 16,
    })
    expect(R.setLatePolicy(courseId, { kind: 'cutoff', cutoffAt: DUE + 3_600_000 }, db)).toEqual({
      ok: false,
      error: { code: 'policy_locked' },
    })
    const other = published({ title: 'Second' })
    const cut = R.createSubmission(
      { assignmentId: other, userId: 'u2', text: 'too late' },
      DUE + 2 * 3_600_000,
      db,
    )
    expect(cut.ok).toBe(true)
    expect(R.latePolicyOf(courseId, db).kind).toBe('deduct_per_day')
  })

  it('refuses past a cut off and moves the due time with an extension', () => {
    const id = published()
    R.setLatePolicy(courseId, { kind: 'cutoff', cutoffAt: DUE + 3_600_000 }, db)
    expect(
      R.createSubmission({ assignmentId: id, userId: 'u1', text: 'late' }, DUE + 2 * 3_600_000, db),
    ).toEqual({ ok: false, error: { code: 'cutoff', cutoffAt: DUE + 3_600_000 } })
    expect(
      R.grantExtension(
        { assignmentId: id, userId: 'u1', newDueAt: DUE + 4 * 3_600_000, grantedBy: 'teacher' },
        NOW,
        db,
      ),
    ).toEqual({ ok: true })
    expect(R.extensionFor(id, 'u1', db)!.grantedBy).toBe('teacher')
    const moved = R.createSubmission(
      { assignmentId: id, userId: 'u1', text: 'in time now' },
      DUE + 3 * 3_600_000,
      db,
    )
    expect((moved as { submission: { late: boolean } }).submission.late).toBe(false)
  })
})
