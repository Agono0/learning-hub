/**
 * Certificates issued from a closed sitting (spec 24.38 ARE-329, 24.63 ARE-486..491).
 *
 * The rules live in `@learning-hub/core/exam-profiles` (`certificates.ts`). What this file adds is the
 * two properties storage has to keep:
 * - the code is unique, so a lookup answers about exactly one certificate, and a collision is refused
 *   rather than overwriting a live one;
 * - the lookup by code is NOT workspace-scoped on purpose: a certificate is meant to be checkable by
 *   someone outside the workspace, so the code alone is the key (ARE-487 rule 3). Every other read
 *   here is scoped to the workspace the request acts in.
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  issueCertificate,
  normalizeVerificationCode,
  revocationForDecision,
  revokeCertificate,
  type CertificateRule,
  type ExamCertificate,
  type IssueRefusal,
  type RevocationClass,
} from '@learning-hub/core/exam-profiles'
import { getDb, type LearningHubDB } from '../client'
import {
  examAttempts,
  examCertificates,
  examProfiles,
  workspaces,
  type ExamCertificateRow,
} from '../schema'
import { installScopeMatches } from './install-scope'

export interface ExamCertificateOptions {
  db?: LearningHubDB
  now?: Date
  workspaceId?: string | null
}

const nowIso = (opts: ExamCertificateOptions) => (opts.now ?? new Date()).toISOString()

function dbOf(opts: ExamCertificateOptions): LearningHubDB {
  return opts.db ?? getDb()
}

function toCertificate(row: ExamCertificateRow): ExamCertificate {
  return {
    id: row.id,
    attemptId: row.attemptId,
    workspaceId: row.workspaceId,
    code: row.code,
    attestation: {
      examNameEn: row.examNameEn,
      examNameAr: row.examNameAr,
      issuerName: row.issuerName,
      points: row.points,
      maxPoints: row.maxPoints,
      fraction: row.fraction,
      rule: row.rule as CertificateRule,
      issuedAtMs: new Date(row.issuedAt).getTime(),
    },
    state: row.state as ExamCertificate['state'],
    issuedBy: row.issuedBy,
    revokedAtMs: row.revokedAt ? new Date(row.revokedAt).getTime() : null,
    revocationClass: (row.revocationClass as RevocationClass | null) ?? null,
  }
}

/** The issuer's public name, or a neutral one when the workspace has no identity row (ARE-486 rule 2). */
export function issuerNameFor(workspaceId: string | null, opts: ExamCertificateOptions = {}): string {
  const row = dbOf(opts).select().from(workspaces).where(eq(workspaces.id, workspaceId)).get()
  return row?.name?.trim() || 'Learning HUB'
}

/** Every certificate issued from a sitting, oldest first. */
export function listCertificatesForAttempt(
  attemptId: number,
  opts: ExamCertificateOptions = {},
): ExamCertificate[] {
  const db = dbOf(opts)
  // This is a workspace-owned read; `code` lookup remains public by design for external checks.
  return db
    .select()
    .from(examCertificates)
    .where(
      opts.workspaceId
        ? and(
            eq(examCertificates.attemptId, attemptId),
            installScopeMatches(examCertificates.workspaceId, opts.workspaceId),
          )
        : eq(examCertificates.attemptId, attemptId),
    )
    .orderBy(asc(examCertificates.id))
    .all()
    .map(toCertificate)
}

/**
 * A certificate by its code, from anywhere: the public check's only read (ARE-487). Normalised first,
 * so a code typed with dashes, spaces or a lower-case O still finds its row.
 */
export function getCertificateByCode(
  code: string,
  opts: ExamCertificateOptions = {},
): ExamCertificate | null {
  const normalized = normalizeVerificationCode(code)
  if (normalized === '') return null
  const row = dbOf(opts)
    .select()
    .from(examCertificates)
    .where(eq(examCertificates.code, normalized))
    .get()
  return row ? toCertificate(row) : null
}

export type IssueCertificateResult =
  { ok: true; certificate: ExamCertificate } | { ok: false; code: IssueRefusal }

/**
 * Issue the certificate a closed sitting earns. A sitting that already has a live certificate is
 * refused (`already_issued`); a revoked one does not block a re-issue, which is how a dispute that
 * moved the score ends (ARE-490 rule 4). The exam's names come from the profile the sitting was
 * assembled from, so a certificate never names a different exam than the result page does.
 */
export function issueCertificateForAttempt(
  attemptId: number,
  input: {
    workspaceId: string | null
    rule: CertificateRule
    requirePassed: boolean
    random: Uint8Array
    issuedBy: string
  },
  opts: ExamCertificateOptions = {},
): IssueCertificateResult {
  const db = dbOf(opts)
  const attempt = db.select().from(examAttempts).where(eq(examAttempts.id, attemptId)).get()
  if (!attempt || attempt.workspaceId !== input.workspaceId) return { ok: false, code: 'no_score' }
  const profile = db
    .select({ nameEn: examProfiles.nameEn, nameAr: examProfiles.nameAr })
    .from(examProfiles)
    .where(eq(examProfiles.id, attempt.profileId))
    .get()
  // Parent attempt ownership is enforced before this lookup. Stale or out-of-band child rows from
  // another workspace are excluded by the child workspace column.
  const existing = listCertificatesForAttempt(attemptId, {
    ...opts,
    workspaceId: input.workspaceId,
  })
  if (existing.some((c) => c.state === 'issued')) return { ok: false, code: 'already_issued' }
  const result = issueCertificate({
    attemptId,
    attemptStatus: attempt.status,
    workspaceId: input.workspaceId,
    issuerName: issuerNameFor(input.workspaceId, opts),
    examNameEn: profile?.nameEn ?? 'Exam',
    examNameAr: profile?.nameAr ?? 'اختبار',
    score: attempt.score
      ? {
          points: attempt.score.points,
          maxPoints: attempt.score.maxPoints,
          fraction: attempt.score.fraction,
        }
      : null,
    passed: attempt.passed,
    rule: input.rule,
    requirePassed: input.requirePassed,
    random: input.random,
    issuedBy: input.issuedBy,
    nowMs: (opts.now ?? new Date()).getTime(),
    existingCodes: existing.map((c) => c.code),
  })
  if (!result.ok) return result
  const at = nowIso(opts)
  const inserted = db
    .insert(examCertificates)
    .values({
      attemptId,
      workspaceId: input.workspaceId,
      code: result.certificate.code,
      examNameEn: result.certificate.attestation.examNameEn,
      examNameAr: result.certificate.attestation.examNameAr,
      issuerName: result.certificate.attestation.issuerName,
      points: result.certificate.attestation.points,
      maxPoints: result.certificate.attestation.maxPoints,
      fraction: result.certificate.attestation.fraction,
      rule: result.certificate.attestation.rule,
      resultVersion: null,
      issuedAt: at,
      issuedBy: input.issuedBy,
      state: 'issued',
      createdAt: at,
      updatedAt: at,
    })
    .returning({ id: examCertificates.id })
    .get()
  return { ok: true, certificate: { ...result.certificate, id: inserted?.id ?? 0 } }
}

/**
 * Revoke every live certificate of a sitting, with its reason class. Called when a dispute moved the
 * score: what an already-shared code answers changes to `revoked`, and a new certificate is a new
 * issue (ARE-486 rule 4).
 */
export function revokeCertificatesForAttempt(
  attemptId: number,
  revocationClass: RevocationClass,
  opts: ExamCertificateOptions = {},
): number {
  const db = dbOf(opts)
  const at = nowIso(opts)
  const live = listCertificatesForAttempt(attemptId, opts).filter((c) => c.state === 'issued')
  for (const certificate of live) {
    const revoked = revokeCertificate(certificate, revocationClass, new Date(at).getTime())
    db.update(examCertificates)
      .set({
        state: revoked.state,
        revokedAt: at,
        revocationClass: revoked.revocationClass,
        updatedAt: at,
      })
      .where(and(eq(examCertificates.id, certificate.id), eq(examCertificates.state, 'issued')))
      .run()
  }
  return live.length
}

/** The class a decision revokes with, or null when it changed nothing (ARE-556 rule 1). */
export function revocationClassFor(
  decision: Parameters<typeof revocationForDecision>[0],
): RevocationClass | null {
  return revocationForDecision(decision)
}
