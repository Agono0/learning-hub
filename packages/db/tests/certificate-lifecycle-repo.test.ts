/** Certificate after issue: re-issue, revoke, expiry, re-certification and the code check (LMS-131 to LMS-134). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cert-')), 'r.db')

const DAY = 86_400_000
const staff = { id: 'staff', role: 'publisher' }
let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let R: typeof import('../src/repos')

async function seedCourse(title: string, validity: number | null) {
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
  if (validity !== null) R.setValidity(courseId, validity, staff)
  return { courseId, unitId: unit.id }
}

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  R = await import('../src/repos')
})

describe('expiry is fixed at issue', () => {
  it('stamps no expiry when the course states no period, and keeps it when the period changes later', async () => {
    const a = await seedCourse('No period', null)
    expect(
      R.issueCertificate({ workspaceId: null }, a.courseId, 'staff').issued!.expiresAt,
    ).toBeNull()
    const b = await seedCourse('Twelve months', 12)
    const issued = R.issueCertificate({ workspaceId: null }, b.courseId, 'staff').issued!
    expect(Date.parse(issued.expiresAt!) - Date.parse(issued.issuedAt)).toBeGreaterThan(360 * DAY)
    R.setValidity(b.courseId, 1, staff)
    expect(R.getCertificateView(b.courseId, 'staff', false)!.expiresAt).toBe(issued.expiresAt)
    expect(R.setValidity(b.courseId, 500, staff)).toEqual({
      ok: false,
      error: { code: 'bad_period' },
    })
  })
})

describe('re-issue keeps the code and needs a current, complete audit', () => {
  it('refuses without an audit, then re-issues once, then says nothing changed', async () => {
    const { courseId, unitId } = await seedCourse('Reissue', null)
    const before = R.issueCertificate({ workspaceId: null }, courseId, 'staff').issued!
    expect(R.reissue(courseId, staff)).toEqual({ ok: false, error: { code: 'audit_missing' } })
    R.runAudit(courseId, staff)
    expect(R.getCertificateView(courseId, 'staff', false)!.reissueDue).toBe(true)
    const res = R.reissue(courseId, staff, Date.now() + 1000)
    expect(res.ok && res.value.code).toBe(before.code)
    expect(
      db.select().from(S.certificates).where(eq(S.certificates.courseId, courseId)).all(),
    ).toHaveLength(1)
    const view = R.getCertificateView(courseId, 'staff', false)!
    expect(view.history).toHaveLength(1)
    expect(view.history[0]!.reason).toBe('reissued')
    expect(view.reissuedAt).not.toBeNull()
    expect(R.reissue(courseId, staff)).toEqual({ ok: false, error: { code: 'nothing_changed' } })
    // A new lesson changes the content, so the old audit is out of date.
    db.insert(S.lessons).values({ unitId, title: 'Two' }).run()
    expect(R.reissue(courseId, staff)).toEqual({ ok: false, error: { code: 'audit_stale' } })
    R.runAudit(courseId, staff)
    expect(R.reissue(courseId, staff)).toEqual({ ok: false, error: { code: 'audit_incomplete' } })
    // A refused re-issue leaves the certificate as it was.
    expect(R.getCertificateView(courseId, 'staff', false)!.history).toHaveLength(1)
  })
})

describe('revoke is permanent and its reason stays internal', () => {
  it('shows a revoked code as revoked with the title only', async () => {
    const { courseId } = await seedCourse('Revoke', null)
    const cert = R.issueCertificate({ workspaceId: null }, courseId, 'staff').issued!
    expect(R.revoke(courseId, { reason: 'because', note: '' }, staff)).toEqual({
      ok: false,
      error: { code: 'bad_reason' },
    })
    expect(R.revoke(courseId, { reason: 'integrity_finding', note: 'copied work' }, staff).ok).toBe(
      true,
    )
    // The certificate is the learner's record, not a workspace's, so the audit row is keyed to the
    // learner and names who revoked it. The refused second revoke above wrote nothing.
    const trail = db
      .select()
      .from(S.workspaceAuditLog)
      .where(eq(S.workspaceAuditLog.action, 'certificate.revoked'))
      .all()
    expect(trail).toHaveLength(1)
    expect(trail[0]!.scope).toBe('principal')
    expect(trail[0]!.scopeKey).toBe('staff')
    expect(trail[0]!.workspaceId).toBeNull()
    expect(trail[0]!.actor).toBe('staff')
    expect(trail[0]!.newValue).toMatchObject({ state: 'revoked', reason: 'integrity_finding' })

    const check = R.checkCode(cert.code)
    expect(check).toEqual({ found: true, state: 'revoked', courseTitle: 'Revoke', legacy: true })
    expect(JSON.stringify(check)).not.toContain('integrity')
    expect(R.getCertificateView(courseId, 'staff', true)!.revoked!.reason).toBe('integrity_finding')
    expect(R.getCertificateView(courseId, 'staff', false)!.revoked).toBeUndefined()
    expect(R.revoke(courseId, { reason: 'issued_in_error', note: '' }, staff)).toEqual({
      ok: false,
      error: { code: 'revoked' },
    })
    R.runAudit(courseId, staff)
    expect(R.reissue(courseId, staff)).toEqual({ ok: false, error: { code: 'revoked' } })
  })
})

describe('re-certification of an expired certificate', () => {
  it('gives a new code, keeps one row and leaves the old code expired', async () => {
    const { courseId } = await seedCourse('Recert', 1)
    const cert = R.issueCertificate({ workspaceId: null }, courseId, 'staff').issued!
    const later = Date.now() + 40 * DAY
    expect(R.recertify(courseId, staff, Date.now())).toEqual({
      ok: false,
      error: { code: 'not_expired' },
    })
    expect(R.getCertificateView(courseId, 'staff', false, later)!.state).toBe('expired')
    expect(R.recertify(courseId, staff, later)).toEqual({
      ok: false,
      error: { code: 'audit_missing' },
    })
    R.runAudit(courseId, staff)
    const res = R.recertify(courseId, staff, later)
    expect(res.ok).toBe(true)
    const next = res.ok ? res.value.code : ''
    expect(next).not.toBe(cert.code)
    expect(
      db.select().from(S.certificates).where(eq(S.certificates.courseId, courseId)).all(),
    ).toHaveLength(1)
    const old = R.checkCode(cert.code, later)
    expect(old.state).toBe('expired')
    expect(R.checkCode(next, later).state).toBe('issued')
  })
})

describe('checking a code', () => {
  it('finds nothing for a partial or mistyped code and never leaks a score', async () => {
    const { courseId } = await seedCourse('Check', null)
    const cert = R.issueCertificate({ workspaceId: null }, courseId, 'staff').issued!
    expect(R.checkCode(cert.code.slice(0, 8))).toEqual({ found: false })
    expect(R.checkCode('')).toEqual({ found: false })
    const found = R.checkCode(cert.code.toLowerCase())
    expect(found).toMatchObject({
      found: true,
      state: 'issued',
      courseTitle: 'Check',
      legacy: true,
    })
    expect(found).not.toHaveProperty('holderName')
    expect(JSON.stringify(found)).not.toContain('examScore')
    R.setHolderName(courseId, '  Sam  ', staff)
    expect(R.checkCode(cert.code).holderName).toBe('Sam')
    R.setHolderName(courseId, '  ', staff)
    expect(R.checkCode(cert.code)).not.toHaveProperty('holderName')
  })
})
