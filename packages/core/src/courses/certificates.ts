/**
 * Certificate lifecycle (spec LMS-229 to LMS-233, LMS-131 to LMS-133). Builds on what shipped in
 * `curriculum/progress.ts` (`certificateEligibility`, `certificateCode`), which stays as is.
 * AS-BUILT note: the shipped code alphabet still holds L, a look-alike under the room code rule,
 * and the shipped code has no check character. This file adds the stricter code for new issues
 * and reads old codes as `legacy` instead of rejecting them.
 *
 * AS-BUILT boundary: nothing in this file is wired to the app. There is no route and no page for
 * these helpers, and nothing here claims a verified completion. The live certificate path is the
 * pre-existing POST `/api/curriculum/courses/:id/certificate`, which checks the course rules and
 * runs no audit. The audit-gated re-issue, the owner-only revoke and the public check below are
 * helpers with their own tests only; wiring them needs an audit record and a verified owner first.
 */

/** No 0, 1, I, L or O, like the room code alphabet. */
export const CERT_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
/** Proposal in LMS-133: 10 random characters plus one check character. */
export const CERT_BODY_LENGTH = 10

function checkChar(body: string): string {
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    sum += (CERT_ALPHABET.indexOf(body[i]!) + 1) * (i + 1)
  }
  return CERT_ALPHABET[sum % CERT_ALPHABET.length]!
}

/** Builds a code from random integers, one per body character. Not derived from any id. */
export function newCertificateCode(randoms: number[]): string {
  if (randoms.length !== CERT_BODY_LENGTH) throw new Error(`need ${CERT_BODY_LENGTH} random values`)
  const body = randoms
    .map((r) => CERT_ALPHABET[Math.abs(Math.trunc(r)) % CERT_ALPHABET.length])
    .join('')
  return `LH-${body.slice(0, 5)}-${body.slice(5)}${checkChar(body)}`
}

const NEW_FORMAT = /^LH-([A-Z2-9]{5})-([A-Z2-9]{5})([A-Z2-9])$/
const LEGACY_FORMAT = /^LH-[A-Z2-9]{4}-[A-Z2-9]{4}$/

export type CodeCheck = 'valid' | 'legacy' | 'bad_check' | 'malformed'

/** A typo in a new style code is caught by the check character. A partial code is malformed. */
export function checkCertificateCode(input: string): CodeCheck {
  const code = input.trim().toUpperCase()
  const m = NEW_FORMAT.exec(code)
  if (m) {
    const body = m[1]! + m[2]!
    if ([...body].some((c) => !CERT_ALPHABET.includes(c))) return 'malformed'
    return checkChar(body) === m[3] ? 'valid' : 'bad_check'
  }
  return LEGACY_FORMAT.test(code) ? 'legacy' : 'malformed'
}

export interface CertificateSnapshot {
  title: string
  hours: number | null
  examScore: number | null
  ruleVersion: number
  contentVersion: number
}

export interface CertificateRow {
  courseId: number
  code: string
  issuedAt: string
  snapshot: CertificateSnapshot
  state: 'issued' | 'revoked'
  revokedAt?: string
  /** Internal only. Never part of the public payload. */
  revokeReason?: RevokeReason
  revokeNote?: string
  reissuedAt?: string
  history: { issuedAt: string; snapshot: CertificateSnapshot }[]
}

export type IssueError =
  { code: 'not_eligible'; missing: string[] } | { code: 'course_retired_before_completion' }

/**
 * Issues once per course: a second issue returns the same row and code. The snapshot is taken
 * at issue time, so a later course change never alters it.
 */
export function issueCertificate(
  existing: CertificateRow | null,
  input: {
    courseId: number
    eligible: boolean
    missing: string[]
    retired: boolean
    completedBeforeRetirement: boolean
    snapshot: CertificateSnapshot
    now: string
    code: string
  },
): { ok: true; row: CertificateRow; created: boolean } | { ok: false; error: IssueError } {
  if (existing) return { ok: true, row: existing, created: false }
  if (input.retired && !input.completedBeforeRetirement) {
    return { ok: false, error: { code: 'course_retired_before_completion' } }
  }
  if (!input.eligible) return { ok: false, error: { code: 'not_eligible', missing: input.missing } }
  return {
    ok: true,
    created: true,
    row: {
      courseId: input.courseId,
      code: input.code,
      issuedAt: input.now,
      snapshot: input.snapshot,
      state: 'issued',
      history: [],
    },
  }
}

/**
 * Re-issue keeps the code and replaces the snapshot and date only after the audit passes. A
 * failed audit leaves the row untouched. The earlier issue stays in history.
 */
export function reissueCertificate(
  row: CertificateRow,
  input: { auditPassed: boolean; snapshot: CertificateSnapshot; now: string },
): { ok: true; row: CertificateRow } | { ok: false; row: CertificateRow } {
  if (row.state === 'revoked' || !input.auditPassed) return { ok: false, row }
  return {
    ok: true,
    row: {
      ...row,
      issuedAt: input.now,
      reissuedAt: input.now,
      snapshot: input.snapshot,
      history: [...row.history, { issuedAt: row.issuedAt, snapshot: row.snapshot }],
    },
  }
}

/** A re-issue runs when the content version changed and an audit passes, never on every edit. */
export function shouldReissue(row: CertificateRow, currentContentVersion: number): boolean {
  return row.state === 'issued' && row.snapshot.contentVersion !== currentContentVersion
}

/** Proposal in LMS-132. */
export const REVOKE_REASONS = ['issued_in_error', 'course_withdrawn', 'integrity_finding'] as const
export type RevokeReason = (typeof REVOKE_REASONS)[number]

export type RevokeError =
  { code: 'bad_reason' } | { code: 'not_owner'; currentOwner: string } | { code: 'already_revoked' }

export function revokeCertificate(
  row: CertificateRow,
  input: { reason: string; note: string; by: string; currentOwner: string; now: string },
): { ok: true; row: CertificateRow } | { ok: false; error: RevokeError } {
  if (!(REVOKE_REASONS as readonly string[]).includes(input.reason)) {
    return { ok: false, error: { code: 'bad_reason' } }
  }
  if (input.by !== input.currentOwner) {
    return { ok: false, error: { code: 'not_owner', currentOwner: input.currentOwner } }
  }
  if (row.state === 'revoked') return { ok: false, error: { code: 'already_revoked' } }
  return {
    ok: true,
    row: {
      ...row,
      state: 'revoked',
      revokedAt: input.now,
      revokeReason: input.reason as RevokeReason,
      revokeNote: input.note,
    },
  }
}

/** What anyone can see by checking a code. Never the score, the reason or the note. */
export interface PublicCheck {
  found: boolean
  state?: 'issued' | 'revoked'
  courseTitle?: string
  issuedAt?: string
  /** Absent, not blank, when the holder hid their name. */
  holderName?: string
  note?: string
}

export const CHECK_DISCLAIMER =
  'A valid code shows the course was completed under the stated rule version. It is not proof of identity.'

export function publicCheck(
  typed: string,
  rows: CertificateRow[],
  holderName: (row: CertificateRow) => string | null,
): PublicCheck {
  const kind = checkCertificateCode(typed)
  if (kind === 'malformed' || kind === 'bad_check') return { found: false }
  const code = typed.trim().toUpperCase()
  const row = rows.find((r) => r.code === code)
  if (!row) return { found: false }
  if (row.state === 'revoked') {
    return { found: true, state: 'revoked', courseTitle: row.snapshot.title }
  }
  const name = holderName(row)
  return {
    found: true,
    state: 'issued',
    courseTitle: row.snapshot.title,
    issuedAt: row.issuedAt,
    ...(name ? { holderName: name } : {}),
    note: CHECK_DISCLAIMER,
  }
}

/** The page shows a score only when the learner chose to include it. */
export function printableFields(
  row: CertificateRow,
  includeScore: boolean,
): { title: string; date: string; hours: number | null; code: string; score?: number } {
  const base = {
    title: row.snapshot.title,
    date: row.issuedAt,
    hours: row.snapshot.hours,
    code: row.code,
  }
  return includeScore && row.snapshot.examScore !== null
    ? { ...base, score: row.snapshot.examScore }
    : base
}

/** The delete confirm names the certificate only when one exists. */
export function deleteWarning(certificateExists: boolean): string | null {
  return certificateExists
    ? 'A certificate exists for this course and will be lost. Retire the course instead to keep it.'
    : null
}

/** Lookups per address inside a window; the limit is stated once it is hit. */
export function lookupAllowed(
  recent: number[],
  now: number,
  limit = 10,
  windowMs = 60_000,
): { allowed: boolean; message?: string } {
  const inWindow = recent.filter((t) => now - t < windowMs).length
  return inWindow >= limit
    ? { allowed: false, message: `Too many checks. The limit is ${limit} per minute.` }
    : { allowed: true }
}

/** The state a person sees. `expired` is read from the stored expiry date, never stored itself. */
export type CertificateDisplayState = 'issued' | 'revoked' | 'expired'

/**
 * Adds whole calendar months to an ISO date. The day is clamped to the end of a shorter month, so
 * 31 January plus one month is 28 or 29 February. Returns null for no validity period (LMS-134
 * rule 1: a certificate without a period never expires).
 */
export function expiryFrom(issuedAtIso: string, months: number | null): string | null {
  if (months === null || !Number.isInteger(months) || months <= 0) return null
  const d = new Date(issuedAtIso)
  if (Number.isNaN(d.getTime())) return null
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d.toISOString()
}

/** Revoked wins over expired. A certificate is expired from the instant of its expiry date. */
export function displayState(
  state: 'issued' | 'revoked',
  expiresAt: string | null,
  now: number,
): CertificateDisplayState {
  if (state === 'revoked') return 'revoked'
  return expiresAt !== null && Date.parse(expiresAt) <= now ? 'expired' : 'issued'
}

/** Validity periods a course may state, in months. Nothing outside 1 to 120 is accepted. */
export const MAX_VALIDITY_MONTHS = 120
export function validValidityMonths(months: unknown): months is number {
  return (
    Number.isInteger(months) && (months as number) >= 1 && (months as number) <= MAX_VALIDITY_MONTHS
  )
}

/** Free text note kept for the owner. Trimmed and capped so a log row stays small. */
export const REVOKE_NOTE_MAX = 500
