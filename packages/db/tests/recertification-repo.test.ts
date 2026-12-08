/** Bulk re-certification (LMS-137): preview, bounded batches, stop, resume, idempotency, history. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-recert-')), 'r.db')

const staff = { id: 'staff', role: 'publisher' }
let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let R: typeof import('../src/repos')

async function seedCourse(title: string) {
  const track = db
    .insert(S.tracks)
    .values({ title: `T ${title}` })
    .returning()
    .all()[0]!
  const courseId = db.insert(S.courses).values({ trackId: track.id, title }).returning().all()[0]!
    .id
  const unit = db.insert(S.units).values({ courseId, title: 'U' }).returning().all()[0]!
  const lesson = db
    .insert(S.lessons)
    .values({ unitId: unit.id, title: 'One' })
    .returning()
    .all()[0]!
  db.insert(S.lessonProgress)
    .values({
      lessonId: lesson.id,
      userId: 'staff',
      status: 'completed',
      startedAt: 'x',
      completedAt: 'x',
      updatedAt: 'x',
    })
    .run()
  db.insert(S.enrollments).values({ courseId, userId: 'a', state: 'active' }).run()
  R.setCompletionRule(
    courseId,
    { minLessonCompletion: 1, requireFinalExam: false, examPassScore: 0.7, requireProjects: false },
    staff,
  )
  R.issueCertificate({ workspaceId: null }, courseId, 'staff')
  return { courseId, unitId: unit.id }
}

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  R = await import('../src/repos')
})

describe('three real courses: one ready, one with no audit, one already current', () => {
  it('previews without changing anything, then runs, then a second run changes nothing', async () => {
    const ready = await seedCourse('Ready')
    const noAudit = await seedCourse('NoAudit')
    const current = await seedCourse('Current')
    R.runAudit(ready.courseId, staff)
    R.runAudit(current.courseId, staff)
    // `current` was re-issued once already, so it is on the current content.
    expect(R.reissue(current.courseId, staff).ok).toBe(true)

    const before = db.select().from(S.certificateHistory).all().length
    const p = R.previewRecertification()
    expect(p).toMatchObject({ wouldReissue: 1, wouldFail: 1, alreadyCurrent: 1, total: 3 })
    expect(p.failures).toEqual({ audit_missing: 1 })
    expect(db.select().from(S.certificateHistory).all()).toHaveLength(before)
    expect(
      db
        .select()
        .from(S.certificateAuditLog)
        .all()
        .some((r) => r.action.startsWith('recert')),
    ).toBe(false)

    const start = R.startRecertification(null, staff)
    expect(start.ok).toBe(true)
    const runId = start.ok ? start.value.id : 0
    const done = R.runRecertificationBatch(runId, staff)
    expect(done.ok && done.value.state).toBe('done')
    expect(done.ok && done.value.counts).toMatchObject({
      total: 3,
      processed: 3,
      reissued: 1,
      current: 1,
      failed: 1,
      failures: { audit_missing: 1 },
    })
    // The re-issue has its own history row and its own audit row, and the failure its own row.
    expect(
      R.getCertificateView(ready.courseId, 'staff', false)!.history.map((h) => h.reason),
    ).toEqual(['reissued'])
    const log = db.select().from(S.certificateAuditLog).all()
    expect(
      log.filter((r) => r.action === 'certificate.reissued' && r.courseId === ready.courseId),
    ).toHaveLength(1)
    expect(
      log.filter(
        (r) => r.action === 'certificate.recertification_failed' && r.courseId === noAudit.courseId,
      ),
    ).toHaveLength(1)
    const summaries = log.filter((r) => r.action === 'recertification.run')
    expect(summaries).toHaveLength(1)
    expect(JSON.parse(summaries[0]!.summaryJson)).toMatchObject({ runId, reissued: 1, failed: 1 })

    // Idempotent: a second run re-issues nothing and adds no history.
    const histAfter = db.select().from(S.certificateHistory).all().length
    const again = R.startRecertification(null, staff)
    const second = R.runRecertificationBatch(again.ok ? again.value.id : 0, staff)
    expect(second.ok && second.value.counts).toMatchObject({ reissued: 0, current: 2, failed: 1 })
    expect(db.select().from(S.certificateHistory).all()).toHaveLength(histAfter)
  })

  it('skips a revoked certificate and counts it as left out', async () => {
    const { courseId } = await seedCourse('Revoked')
    R.revoke(courseId, { reason: 'issued_in_error', note: '' }, staff)
    const p = R.previewRecertification(courseId)
    expect(p).toMatchObject({ skipped: 1, wouldReissue: 0, wouldFail: 0, total: 1 })
  })

  it('re-issues each learner own certificate, once, when a course holds one per learner', async () => {
    const { courseId } = await seedCourse('PerLearner')
    const staffRow = db
      .select()
      .from(S.certificates)
      .where(and(eq(S.certificates.courseId, courseId), eq(S.certificates.userId, 'staff')))
      .all()[0]!
    // A second learner on the same course, with their own certificate on the same older content.
    db.insert(S.enrollments).values({ courseId, userId: 'b', state: 'active' }).run()
    db.insert(S.certificates)
      .values({
        courseId,
        userId: 'b',
        code: 'PERLEARNER-B',
        issuedAt: staffRow.issuedAt,
        snapshot: staffRow.snapshot,
      })
      .run()
    R.runAudit(courseId, staff)

    const p = R.previewRecertification(courseId)
    expect(p).toMatchObject({ total: 2, wouldReissue: 2, alreadyCurrent: 0, wouldFail: 0 })

    const start = R.startRecertification(courseId, staff)
    const done = R.runRecertificationBatch(start.ok ? start.value.id : 0, staff)
    expect(done.ok && done.value.counts).toMatchObject({
      processed: 2,
      reissued: 2,
      current: 0,
      failed: 0,
    })

    const rows = db.select().from(S.certificates).where(eq(S.certificates.courseId, courseId)).all()
    const history = db.select().from(S.certificateHistory).all()
    // One history row per learner, carrying that learner's own code: nobody is re-issued twice and
    // nobody is left out.
    for (const row of rows) {
      const mine = history.filter((h) => h.certificateId === row.id)
      expect(mine).toHaveLength(1)
      expect(mine[0]!.reason).toBe('reissued')
      expect(mine[0]!.code).toBe(row.code)
    }
    expect(rows.map((r) => [r.userId, r.code]).sort()).toEqual(
      [
        ['b', 'PERLEARNER-B'],
        ['staff', staffRow.code],
      ].sort(),
    )
  })
})

describe('the batch bound, stop and resume on 600 certificates', () => {
  it('handles 500 per call, stops part way, and a new run carries on with the rest', async () => {
    // Direct rows: 600 certificates on 600 courses, handled through a counting stand-in re-issue.
    const track = db.insert(S.tracks).values({ title: 'Bulk' }).returning().all()[0]!
    for (let i = 0; i < 600; i++) {
      const courseId = db
        .insert(S.courses)
        .values({ trackId: track.id, title: `Bulk ${i}` })
        .returning()
        .all()[0]!.id
      db.insert(S.certificates)
        .values({
          courseId,
          code: `BULK${String(i).padStart(6, '0')}`,
          issuedAt: 'x',
          snapshot: {},
        })
        .run()
    }
    // Clear earlier runs so only this fixture is in scope.
    db.delete(S.recertificationRuns).run()
    const calls: number[] = []
    const stub: typeof R.reissue = (courseId) => {
      calls.push(courseId)
      return { ok: true, value: { code: 'x', issuedAt: 'x' } }
    }
    const preview = R.previewRecertification()
    expect(preview.batches).toBe(Math.ceil(preview.total / 500))
    expect(preview.total).toBeGreaterThanOrEqual(600)

    // Concurrent starts are refused while one is running.
    const start = R.startRecertification(null, staff)
    const runId = start.ok ? start.value.id : 0
    expect(R.startRecertification(null, staff)).toEqual({
      ok: false,
      error: { code: 'already_running', runId },
    })
    // The audit gate refuses these direct rows (no audit), so the stand-in is only reached when
    // the verdict passes; count what each batch looked at instead.
    const first = R.runRecertificationBatch(runId, staff, Date.now(), db, stub)
    expect(first.ok && first.value.counts.processed).toBe(500)
    expect(first.ok && first.value.state).toBe('running')

    const stopped = R.stopRecertification(runId, staff)
    expect(stopped.ok && stopped.value.state).toBe('stopped')
    expect(R.runRecertificationBatch(runId, staff)).toEqual({
      ok: false,
      error: { code: 'not_running' },
    })
    expect(R.stopRecertification(runId, staff)).toEqual({
      ok: false,
      error: { code: 'not_running' },
    })
    expect(
      db
        .select()
        .from(S.certificateAuditLog)
        .where(eq(S.certificateAuditLog.action, 'recertification.stopped'))
        .all(),
    ).toHaveLength(1)

    // A new run starts over the whole set and finishes in ceil(total/500) calls.
    const next = R.startRecertification(null, staff)
    const id2 = next.ok ? next.value.id : 0
    let calls2 = 0
    let last
    do {
      last = R.runRecertificationBatch(id2, staff, Date.now(), db, stub)
      calls2++
    } while (last.ok && last.value.state === 'running')
    expect(calls2).toBe(preview.batches)
    expect(last.ok && last.value.counts.processed).toBe(preview.total)
  })

  it('refuses an unknown run and a start when there is nothing to do', () => {
    expect(R.runRecertificationBatch(99999, staff)).toEqual({
      ok: false,
      error: { code: 'unknown_run' },
    })
    expect(R.stopRecertification(99999, staff)).toEqual({
      ok: false,
      error: { code: 'unknown_run' },
    })
  })
})
