/**
 * Certificates for a closed sitting and the public check of one (spec 24.38 ARE-329, 24.63 ARE-486 to
 * ARE-491, 24.74 ARE-556).
 *
 * What a certificate is here: an app record that says "this workspace attests that this exam was
 * passed with this score under this rule on this date", plus a random code that lets someone else
 * check that record against the issuer's own data. It is not an accredited credential and the copy
 * says so (ARE-486 rule 5, ARE-489).
 *
 * Three rules this module keeps:
 * - the code is random, never derived from a learner, an attempt or a date, so a code cannot be
 *   guessed from a pattern and the set cannot be walked (ARE-486 rule 1, ARE-487 rule 3);
 * - the public answer has exactly three states, `valid`, `not_valid` and `revoked`, and it is built
 *   field by field, so a learner's name, their workspace id, their attempt id and their other results
 *   cannot reach a visitor (ARE-487 rule 1, ARE-489 rule 1);
 * - the attestation is frozen when it is issued. A later dispute that moves the score revokes the
 *   certificate with its reason class and a re-issue makes a new one; nothing rewrites an issued
 *   attestation (ARE-486 rule 4, ARE-490 rule 4).
 *
 * Pure: no clock (callers pass instants), no IO, no storage, no crypto import (the random bytes come
 * in from the caller, which keeps this testable and keeps the browser build free of node:crypto).
 */
import type { DisputeDecision } from './dispute'

/** How the score on a certificate was aggregated across sittings (ARE-457, ARE-486 rule 1). */
export type CertificateRule = 'single_sitting' | 'best_of_paper' | 'latest_of_paper'

/** The facts a certificate attests, frozen at issue time. */
export interface CertificateAttestation {
  examNameEn: string
  examNameAr: string
  /** The issuer's public name only: never its internal id (ARE-486 rule 2). */
  issuerName: string
  /** Points earned and available, so every number states its denominator (ARE-327 rule 2). */
  points: number
  maxPoints: number
  /** `points / maxPoints`, 0 to 1, rounded to thousandths. */
  fraction: number
  rule: CertificateRule
  /** Server instant, ms since the epoch. */
  issuedAtMs: number
}

export type CertificateState = 'issued' | 'revoked'

/** Why a certificate was revoked. A class, never a free-text reason, so it can be shown publicly. */
export type RevocationClass = 'score_changed' | 'withdrawn_by_holder' | 'issuer_revoked'

export interface ExamCertificate {
  /** Storage id; 0 before the row is written. */
  id: number
  attemptId: number
  /** The workspace that issued it. Never part of a public answer. */
  workspaceId: string
  /** The verification code, as stored (already normalised). */
  code: string
  attestation: CertificateAttestation
  state: CertificateState
  issuedBy: string
  revokedAtMs: number | null
  revocationClass: RevocationClass | null
}

/**
 * Crockford base32: no I, L, O or U, so a code read off paper has no ambiguous character and cannot
 * spell a word. 20 characters is 100 bits of entropy from 16 random bytes.
 */
export const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const CODE_LENGTH = 20
/** Codes are printed in groups of four: `4F7Q-2M9X-...`, which is easier to read back. */
export const CODE_GROUP = 4

/** Encode random bytes as a verification code. The caller owns the randomness (see the header). */
export function encodeVerificationCode(random: Uint8Array): string {
  if (random.length < 16) throw new Error('a verification code needs at least 16 random bytes')
  let out = ''
  let bits = 0
  let value = 0
  for (const byte of random) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5 && out.length < CODE_LENGTH) {
      out += CODE_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
    if (out.length === CODE_LENGTH) break
  }
  if (out.length < CODE_LENGTH) throw new Error('not enough random bytes for a code')
  return out
}

/** `4F7Q2M9X...` to `4F7Q-2M9X-...`, the form a person reads. */
export function formatVerificationCode(code: string): string {
  const groups: string[] = []
  for (let i = 0; i < code.length; i += CODE_GROUP) groups.push(code.slice(i, i + CODE_GROUP))
  return groups.join('-')
}

/**
 * A typed code, in the form the table stores: upper case, separators and spaces gone, and the
 * Crockford confusables folded (O to 0, I and L to 1). Anything else is returned as typed and then
 * fails the shape check, which is what makes a mistyped code answer `not_valid` rather than throw.
 */
export function normalizeVerificationCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
}

/** True when the normalised code is exactly the shape this module issues. */
export function isWellFormedCode(code: string): boolean {
  if (code.length !== CODE_LENGTH) return false
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return false
  return true
}

/** Why a certificate could not be issued. */
export type IssueRefusal =
  'sitting_open' | 'not_passed' | 'no_score' | 'already_issued' | 'no_issuer'

export interface IssueInput {
  attemptId: number
  attemptStatus: 'running' | 'submitted' | 'expired'
  workspaceId: string
  issuerName: string
  examNameEn: string
  examNameAr: string
  /** The stored score of the attempt. Never recomputed here (ARE-327 rule 5). */
  score: { points: number; maxPoints: number; fraction: number } | null
  passed: boolean | null
  rule: CertificateRule
  /** A pass rule the issuer requires; when the paper has none, a certificate cannot claim one. */
  requirePassed: boolean
  random: Uint8Array
  issuedBy: string
  nowMs: number
  /** Codes already issued, so a collision is refused instead of overwriting a live certificate. */
  existingCodes?: readonly string[]
}

export type IssueResult =
  { ok: true; certificate: ExamCertificate } | { ok: false; code: IssueRefusal }

/**
 * Build the certificate a closed sitting earns (ARE-329, ARE-486). The score comes from the stored
 * attempt, so a certificate can never print a number the result page does not.
 */
export function issueCertificate(input: IssueInput): IssueResult {
  if (input.attemptStatus === 'running') return { ok: false, code: 'sitting_open' }
  if (!input.score) return { ok: false, code: 'no_score' }
  if (input.requirePassed && input.passed !== true) return { ok: false, code: 'not_passed' }
  if (input.issuerName.trim() === '') return { ok: false, code: 'no_issuer' }
  const code = encodeVerificationCode(input.random)
  if ((input.existingCodes ?? []).includes(code)) return { ok: false, code: 'already_issued' }
  return {
    ok: true,
    certificate: {
      id: 0,
      attemptId: input.attemptId,
      workspaceId: input.workspaceId,
      code,
      attestation: {
        examNameEn: input.examNameEn,
        examNameAr: input.examNameAr,
        issuerName: input.issuerName.trim(),
        points: input.score.points,
        maxPoints: input.score.maxPoints,
        fraction: Math.round(input.score.fraction * 1000) / 1000,
        rule: input.rule,
        issuedAtMs: input.nowMs,
      },
      state: 'issued',
      issuedBy: input.issuedBy,
      revokedAtMs: null,
      revocationClass: null,
    },
  }
}

/** Revoke a certificate. Idempotent: a revoked certificate keeps its first revocation. */
export function revokeCertificate(
  certificate: ExamCertificate,
  revocationClass: RevocationClass,
  nowMs: number,
): ExamCertificate {
  if (certificate.state === 'revoked') return certificate
  return { ...certificate, state: 'revoked', revokedAtMs: nowMs, revocationClass }
}

/** A dispute decision that moved a question's credit revokes the certificate issued from that score
 * (ARE-486 rule 4, ARE-556 rule 1). A rejection revokes nothing. */
export function revocationForDecision(decision: DisputeDecision | null): RevocationClass | null {
  if (!decision) return null
  if (decision.outcome === 'rejected') return null
  return Math.abs(decision.credit - decision.creditBefore) > 1e-9 ? 'score_changed' : null
}

/**
 * What the public check answers. Exactly three states, and nothing that identifies a person:
 * `not_valid` for an unknown or mistyped code (the same short answer, no suggestions),
 * `revoked` with its date and reason class, and `valid` with the attestation fields.
 */
export type VerificationAnswer =
  | { state: 'not_valid' }
  | { state: 'revoked'; revokedAtMs: number; revocationClass: RevocationClass }
  | {
      state: 'valid'
      attestation: CertificateAttestation
      /** The issuer's own statement of what the check does and does not prove (ARE-489). */
      limits: 'issuer_record_only'
    }

/** The check, from a stored certificate or its absence. */
export function verificationAnswer(
  certificate: ExamCertificate | null | undefined,
): VerificationAnswer {
  if (!certificate) return { state: 'not_valid' }
  if (certificate.state === 'revoked') {
    return {
      state: 'revoked',
      revokedAtMs: certificate.revokedAtMs ?? 0,
      revocationClass: certificate.revocationClass ?? 'issuer_revoked',
    }
  }
  return {
    state: 'valid',
    attestation: { ...certificate.attestation },
    limits: 'issuer_record_only',
  }
}

/**
 * The only body the public route returns. Fields are copied one by one, so anything else on the
 * answer (an id, a workspace, an attempt, a holder's name) cannot reach a visitor even if a later
 * change adds it upstream.
 */
export function publicVerificationBody(answer: VerificationAnswer): VerificationAnswer {
  if (answer.state === 'not_valid') return { state: 'not_valid' }
  if (answer.state === 'revoked') {
    return {
      state: 'revoked',
      revokedAtMs: answer.revokedAtMs,
      revocationClass: answer.revocationClass,
    }
  }
  const a = answer.attestation
  return {
    state: 'valid',
    limits: 'issuer_record_only',
    attestation: {
      examNameEn: a.examNameEn,
      examNameAr: a.examNameAr,
      issuerName: a.issuerName,
      points: a.points,
      maxPoints: a.maxPoints,
      fraction: a.fraction,
      rule: a.rule,
      issuedAtMs: a.issuedAtMs,
    },
  }
}

/** The line under a certificate: an app record, not an accredited credential (ARE-486 rule 5). */
export const CERTIFICATE_NOT_ACCREDITED = 'not_an_accredited_credential'

/** The line that says an image alone proves nothing; only the check does (ARE-489 rule 1). */
export const CERTIFICATE_CHECK_REQUIRED = 'check_the_code_to_verify'

/**
 * Random bytes for a code, from the runtime's own CSPRNG. `globalThis.crypto` is present in Node 22+,
 * in the browser and in the native webview worker, so this needs no platform import and the same code
 * runs on every target.
 */
export function randomCodeBytes(length = 16): Uint8Array {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}
