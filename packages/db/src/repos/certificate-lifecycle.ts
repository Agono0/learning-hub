/**
 * Certificate lifecycle on stored records (spec LMS-131, LMS-132, LMS-133, LMS-134). One row per
 * course stays one row. A re-issue keeps the code and replaces the snapshot and date, and only
 * after the newest completion audit is current and says the course is complete. A revoke is
 * permanent. A re-certification of an expired certificate gives a new code and retires the old
 * one, which keeps reading as expired. Every change writes the earlier state to history and a
 * row to the audit log in the same transaction. Who acts comes from the caller's session, passed
 * in by the route, and never from a request field.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  displayState,
  expiryFrom,
  newCertificateCode,
  checkCertificateCode,
  CERT_BODY_LENGTH,
  REVOKE_NOTE_MAX,
  REVOKE_REASONS,
  validValidityMonths,
  type CertificateDisplayState,
  type RevokeReason,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import {
  certificateAuditLog,
  certificateHistory,
  certificates,
  courseCertificateValidity,
  courses,
} from '../schema'
import { getCourseOverview } from './learning'
import { latestAudit } from './completion-audits'
import { appendAuditEvent } from './workspace-audit-trail'
import { courseWorkspaceId } from './curriculum'
import { inCurriculumWorkspace } from './curriculum-scope'

type Actor = { id: string; role: string }

export interface CertificateView {
  courseId: number
  courseTitle: string
  code: string
  state: CertificateDisplayState
  issuedAt: string
  reissuedAt: string | null
  expiresAt: string | null
  holderName: string | null
  history: { code: string; issuedAt: string; expiresAt: string | null; reason: string }[]
  /** Set only for staff: the reason and note stay internal (LMS-132 rule 3). */
  revoked?: { at: string; reason: string; note: string } | null
  /** True when the course changed after issue and the newest audit is current and complete. */
  reissueDue: boolean
  validityMonths: number | null
}

export type LifecycleError =
  | { code: 'unknown_course' }
  | { code: 'no_certificate' }
  | { code: 'revoked' }
  | { code: 'bad_reason' }
  | { code: 'bad_period' }
  | { code: 'audit_missing' }
  | { code: 'audit_stale' }
  | { code: 'audit_incomplete' }
  | { code: 'nothing_changed' }
  | { code: 'not_expired' }

type Result<T> = { ok: true; value: T } | { ok: false; error: LifecycleError }

function randoms(): number[] {
  return Array.from(crypto.getRandomValues(new Uint8Array(CERT_BODY_LENGTH)))
}

function log(
  db: LearningHubDB,
  courseId: number,
  actor: Actor,
  action: string,
  now: number,
  summary: Record<string, unknown>,
) {
  db.insert(certificateAuditLog)
    .values({
      at: now,
      actorId: actor.id,
      actorRole: actor.role,
      action,
      courseId,
      ruleVersion: null,
      summaryJson: JSON.stringify(summary),
    })
    .run()
}

export function validityFor(courseId: number, db: LearningHubDB = getDb()): number | null {
  return (
    db
      .select()
      .from(courseCertificateValidity)
      .where(
        and(
          eq(courseCertificateValidity.courseId, courseId),
          inCurriculumWorkspace(
            courseCertificateValidity.workspaceId,
            courseWorkspaceId(courseId, db),
          ),
        ),
      )
      .all()[0]?.months ?? null
  )
}

/** Sets or clears the period. It never moves the expiry of a certificate already issued. */
export function setValidity(
  courseId: number,
  months: number | null,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): Result<{ months: number | null }> {
  if (!db.select({ id: courses.id }).from(courses).where(eq(courses.id, courseId)).all()[0]) {
    return { ok: false, error: { code: 'unknown_course' } }
  }
  if (months !== null && !validValidityMonths(months)) {
    return { ok: false, error: { code: 'bad_period' } }
  }
  db.$client
    .transaction(() => {
      if (months === null) {
        db.delete(courseCertificateValidity)
          .where(
            and(
              eq(courseCertificateValidity.courseId, courseId),
              inCurriculumWorkspace(
                courseCertificateValidity.workspaceId,
                courseWorkspaceId(courseId, db),
              ),
            ),
          )
          .run()
      } else {
        db.insert(courseCertificateValidity)
          .values({
            workspaceId: courseWorkspaceId(courseId, db),
            courseId,
            months,
            updatedAt: now,
            updatedBy: actor.id,
          })
          .onConflictDoUpdate({
            target: courseCertificateValidity.courseId,
            set: { months, updatedAt: now, updatedBy: actor.id },
          })
          .run()
      }
      log(db, courseId, actor, 'validity.set', now, { months })
    })
    .immediate()
  return { ok: true, value: { months } }
}

function snapshotNow(
  courseId: number,
  learner: string,
  db: LearningHubDB,
  ruleVersion: number,
  contentVersion: number,
) {
  // The course names its own workspace (#7074): the caller was authorized on this course by the
  // route, so the snapshot reads the workspace the course lives in rather than a second scope the
  // caller would have to pass through every recertification path.
  const owner = db
    .select({ workspaceId: courses.workspaceId })
    .from(courses)
    .where(eq(courses.id, courseId))
    .get()
  const overview = getCourseOverview(
    { workspaceId: owner?.workspaceId ?? null },
    courseId,
    learner,
    db,
  )
  if (!overview) return null
  return {
    title: overview.course.title,
    level: overview.course.level,
    lessons: overview.course.progress.total,
    estHours: overview.course.estHours,
    examScore: overview.exam?.bestScore ?? null,
    projects: overview.projects.map((p) => p.title),
    ruleVersion,
    contentVersion,
  }
}

/** The newest audit as a gate: current, complete, and run on a rule. */
function auditGate(
  courseId: number,
  db: LearningHubDB,
):
  { ok: true; ruleVersion: number; contentVersion: number } | { ok: false; error: LifecycleError } {
  const audit = latestAudit(courseId, db)
  if (!audit) return { ok: false, error: { code: 'audit_missing' } }
  if (audit.stale) return { ok: false, error: { code: 'audit_stale' } }
  const r = audit.result
  if (r.status !== 'done' || !r.complete) return { ok: false, error: { code: 'audit_incomplete' } }
  return { ok: true, ruleVersion: r.ruleVersion, contentVersion: r.contentVersion }
}

export function getCertificateView(
  courseId: number,
  learner: string,
  staff: boolean,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): CertificateView | null {
  const course = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  const row = certificateFor(db, courseId, learner)
  if (!course || !row) return null
  const history = db
    .select()
    .from(certificateHistory)
    .where(
      and(
        eq(certificateHistory.certificateId, row.id),
        inCurriculumWorkspace(certificateHistory.workspaceId, row.workspaceId ?? null),
      ),
    )
    .orderBy(desc(certificateHistory.recordedAt), desc(certificateHistory.id))
    .all()
    .map((h) => ({
      code: h.code,
      issuedAt: h.issuedAt,
      expiresAt: h.expiresAt,
      reason: h.reason,
    }))
  const gate = auditGate(courseId, db)
  const snap = row.snapshot as { contentVersion?: number }
  return {
    courseId,
    courseTitle: course.title,
    code: row.code,
    state: displayState(row.state, row.expiresAt, now),
    issuedAt: row.issuedAt,
    reissuedAt: row.reissuedAt,
    expiresAt: row.expiresAt,
    holderName: row.holderName,
    history,
    ...(staff
      ? {
          revoked:
            row.state === 'revoked'
              ? {
                  at: row.revokedAt ?? '',
                  reason: row.revokeReason ?? '',
                  note: row.revokeNote ?? '',
                }
              : null,
        }
      : {}),
    reissueDue: row.state === 'issued' && gate.ok && snap.contentVersion !== gate.contentVersion,
    validityMonths: validityFor(courseId, db),
  }
}

/**
 * Whether a re-issue would go ahead right now, with no change made. The preview of a bulk
 * re-certification and `reissue` itself read the same checks, so the preview cannot promise a
 * re-issue that the run then refuses for a reason the preview could see.
 */
export function reissueVerdict(
  courseId: number,
  learner: string,
  db: LearningHubDB = getDb(),
): { ok: true } | { ok: false; error: LifecycleError } {
  const row = certificateFor(db, courseId, learner)
  if (!row) return { ok: false, error: { code: 'no_certificate' } }
  if (row.state === 'revoked') return { ok: false, error: { code: 'revoked' } }
  const gate = auditGate(courseId, db)
  if (!gate.ok) return gate
  if ((row.snapshot as { contentVersion?: number }).contentVersion === gate.contentVersion) {
    return { ok: false, error: { code: 'nothing_changed' } }
  }
  return { ok: true }
}

/**
 * The certificate one learner holds for one course, or undefined.
 *
 * A course holds one certificate per learner (22.9 REL-1003), so every lifecycle action reads the row
 * through here: a lookup by course alone would act on another learner's certificate.
 */
function certificateFor(
  db: LearningHubDB,
  courseId: number,
  learner: string,
): typeof certificates.$inferSelect | undefined {
  return db
    .select()
    .from(certificates)
    .where(
      and(
        eq(certificates.courseId, courseId),
        eq(certificates.userId, learner),
        inCurriculumWorkspace(certificates.workspaceId, courseWorkspaceId(courseId, db)),
      ),
    )
    .all()[0]
}

/** Re-issue: same code, new snapshot and date, earlier issue kept in history. */
export function reissue(
  courseId: number,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  learner: string = actor.id,
): Result<{ code: string; issuedAt: string }> {
  const row = certificateFor(db, courseId, learner)
  if (!row) return { ok: false, error: { code: 'no_certificate' } }
  if (row.state === 'revoked') return { ok: false, error: { code: 'revoked' } }
  const gate = auditGate(courseId, db)
  if (!gate.ok) return gate
  if ((row.snapshot as { contentVersion?: number }).contentVersion === gate.contentVersion) {
    return { ok: false, error: { code: 'nothing_changed' } }
  }
  const snapshot = snapshotNow(courseId, actor.id, db, gate.ruleVersion, gate.contentVersion)
  if (!snapshot) return { ok: false, error: { code: 'unknown_course' } }
  const issuedAt = new Date(now).toISOString()
  db.$client
    .transaction(() => {
      db.insert(certificateHistory)
        .values({
          workspaceId: row.workspaceId ?? null,
          certificateId: row.id,
          code: row.code,
          issuedAt: row.reissuedAt ?? row.issuedAt,
          expiresAt: row.expiresAt,
          snapshotJson: JSON.stringify(row.snapshot),
          reason: 'reissued',
          recordedAt: now,
        })
        .run()
      db.update(certificates)
        .set({ issuedAt, reissuedAt: issuedAt, snapshot })
        .where(eq(certificates.id, row.id))
        .run()
      log(db, courseId, actor, 'certificate.reissued', now, {
        contentVersion: gate.contentVersion,
        ruleVersion: gate.ruleVersion,
      })
    })
    .immediate()
  return { ok: true, value: { code: row.code, issuedAt } }
}

/** Revoke: permanent. The reason and note stay internal. */
export function revoke(
  courseId: number,
  input: { reason: string; note: string },
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  learner: string = actor.id,
): Result<{ revokedAt: string }> {
  if (!(REVOKE_REASONS as readonly string[]).includes(input.reason)) {
    return { ok: false, error: { code: 'bad_reason' } }
  }
  const row = certificateFor(db, courseId, learner)
  if (!row) return { ok: false, error: { code: 'no_certificate' } }
  if (row.state === 'revoked') return { ok: false, error: { code: 'revoked' } }
  const revokedAt = new Date(now).toISOString()
  db.$client
    .transaction(() => {
      db.update(certificates)
        .set({
          state: 'revoked',
          revokedAt,
          revokeReason: input.reason as RevokeReason,
          revokeNote: input.note.trim().slice(0, REVOKE_NOTE_MAX),
          revokedBy: actor.id,
        })
        .where(eq(certificates.id, row.id))
        .run()
      log(db, courseId, actor, 'certificate.revoked', now, { reason: input.reason })
      // The certificate belongs to the learner, so the workspace log cannot hold it: the row is keyed
      // to the learner and says who revoked it, which is the question a support ticket asks.
      appendAuditEvent(db, {
        scope: 'principal',
        scopeKey: learner,
        workspaceId: null,
        actor: actor.id,
        action: 'certificate.revoked',
        target: String(courseId),
        targetTitle: row.code,
        oldValue: { state: row.state, expiresAt: row.expiresAt ?? null },
        newValue: { state: 'revoked', reason: input.reason, revokedAt },
      })
    })
    .immediate()
  return { ok: true, value: { revokedAt } }
}

/** Re-certify an expired certificate: new code, the old code stays expired in history. */
export function recertify(
  courseId: number,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  learner: string = actor.id,
): Result<{ code: string; expiresAt: string | null }> {
  const row = certificateFor(db, courseId, learner)
  if (!row) return { ok: false, error: { code: 'no_certificate' } }
  if (row.state === 'revoked') return { ok: false, error: { code: 'revoked' } }
  if (displayState(row.state, row.expiresAt, now) !== 'expired') {
    return { ok: false, error: { code: 'not_expired' } }
  }
  const gate = auditGate(courseId, db)
  if (!gate.ok) return gate
  const snapshot = snapshotNow(courseId, actor.id, db, gate.ruleVersion, gate.contentVersion)
  if (!snapshot) return { ok: false, error: { code: 'unknown_course' } }
  const issuedAt = new Date(now).toISOString()
  const expiresAt = expiryFrom(issuedAt, validityFor(courseId, db))
  let code = ''
  db.$client
    .transaction(() => {
      for (let tries = 0; tries < 8; tries++) {
        const candidate = newCertificateCode(randoms())
        const clash =
          db
            .select({ id: certificates.id })
            .from(certificates)
            .where(eq(certificates.code, candidate))
            .all()[0] ||
          db
            .select({ id: certificateHistory.id })
            .from(certificateHistory)
            .where(eq(certificateHistory.code, candidate))
            .all()[0]
        if (!clash) {
          code = candidate
          break
        }
      }
      if (!code) throw new Error('no free certificate code')
      db.insert(certificateHistory)
        .values({
          workspaceId: row.workspaceId ?? null,
          certificateId: row.id,
          code: row.code,
          issuedAt: row.reissuedAt ?? row.issuedAt,
          expiresAt: row.expiresAt,
          snapshotJson: JSON.stringify(row.snapshot),
          reason: 'recertified',
          recordedAt: now,
        })
        .run()
      db.update(certificates)
        .set({ code, issuedAt, reissuedAt: null, expiresAt, snapshot })
        .where(eq(certificates.id, row.id))
        .run()
      log(db, courseId, actor, 'certificate.recertified', now, { previousExpired: row.expiresAt })
    })
    .immediate()
  return { ok: true, value: { code, expiresAt } }
}

/**
 * What anyone can see by checking a code. Never the score, the reason or the note. A type alias, not
 * an interface: the public body builder takes an input with an index signature, and only an object
 * type literal is granted an implicit index signature, so an interface here would not be assignable.
 */
export type CodeCheck = {
  found: boolean
  state?: CertificateDisplayState
  courseTitle?: string
  issuedAt?: string
  expiresAt?: string | null
  holderName?: string
  /** True for a code from before the check character existed. */
  legacy?: boolean
}

export function checkCode(
  typed: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): CodeCheck {
  const kind = checkCertificateCode(typed)
  if (kind === 'malformed' || kind === 'bad_check') return { found: false }
  const code = typed.trim().toUpperCase()
  const legacy = kind === 'legacy' ? { legacy: true } : {}
  const current = db.select().from(certificates).where(eq(certificates.code, code)).all()[0]
  if (current) {
    const title = db.select().from(courses).where(eq(courses.id, current.courseId)).all()[0]?.title
    const st = displayState(current.state, current.expiresAt, now)
    if (st === 'revoked') return { found: true, state: 'revoked', courseTitle: title, ...legacy }
    return {
      found: true,
      state: st,
      courseTitle: title,
      issuedAt: current.issuedAt,
      expiresAt: current.expiresAt,
      ...(current.holderName ? { holderName: current.holderName } : {}),
      ...legacy,
    }
  }
  const old = db.select().from(certificateHistory).where(eq(certificateHistory.code, code)).all()[0]
  if (!old || old.reason !== 'recertified') return { found: false }
  const cert = db.select().from(certificates).where(eq(certificates.id, old.certificateId)).all()[0]
  const title = cert
    ? db.select().from(courses).where(eq(courses.id, cert.courseId)).all()[0]?.title
    : undefined
  return {
    found: true,
    state: 'expired',
    courseTitle: title,
    issuedAt: old.issuedAt,
    expiresAt: old.expiresAt,
    ...legacy,
  }
}

export const HOLDER_NAME_MAX = 80

/** The holder's own display name for the check page. Empty clears it, and the check hides it. */
export function setHolderName(
  courseId: number,
  name: string | null,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  learner: string = actor.id,
): Result<{ holderName: string | null }> {
  const row = certificateFor(db, courseId, learner)
  if (!row) return { ok: false, error: { code: 'no_certificate' } }
  const clean = name === null ? '' : name.trim().slice(0, HOLDER_NAME_MAX)
  const value = clean === '' ? null : clean
  db.$client
    .transaction(() => {
      db.update(certificates).set({ holderName: value }).where(eq(certificates.id, row.id)).run()
      log(db, courseId, actor, 'certificate.holder_name', now, { shown: value !== null })
    })
    .immediate()
  return { ok: true, value: { holderName: value } }
}
