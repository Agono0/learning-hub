/**
 * Certificates and the public check of one (spec 24.38 ARE-329, 24.63 ARE-486 to ARE-491).
 * The three states, what a check may and may not answer, the random code, and revocation.
 */
import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  type ExamCertificate,
  encodeVerificationCode,
  formatVerificationCode,
  isWellFormedCode,
  issueCertificate,
  normalizeVerificationCode,
  publicVerificationBody,
  revocationForDecision,
  revokeCertificate,
  verificationAnswer,
} from '../src/exam-profiles/certificates'
import type { DisputeDecision } from '../src/exam-profiles/dispute'

const T0 = Date.UTC(2026, 11, 1, 9, 0, 0)

function issued(over: Partial<Parameters<typeof issueCertificate>[0]> = {}): ExamCertificate {
  const result = issueCertificate({
    attemptId: 7,
    attemptStatus: 'submitted',
    workspaceId: 'local',
    issuerName: 'Cairo Study Group',
    examNameEn: 'Arabic language mock',
    examNameAr: 'محاكاة اللغة العربية',
    score: { points: 38, maxPoints: 40, fraction: 0.95 },
    passed: true,
    rule: 'single_sitting',
    requirePassed: true,
    random: randomBytes(16),
    issuedBy: 'owner-1',
    nowMs: T0,
    ...over,
  })
  if (!result.ok) throw new Error(`expected a certificate, got ${result.code}`)
  return result.certificate
}

describe('ARE-486 the code', () => {
  it('is random: two draws differ and both are the right shape', () => {
    const a = encodeVerificationCode(randomBytes(16))
    const b = encodeVerificationCode(randomBytes(16))
    expect(a).not.toBe(b)
    expect(a).toHaveLength(CODE_LENGTH)
    expect(isWellFormedCode(a)).toBe(true)
    expect(isWellFormedCode(b)).toBe(true)
  })

  it('uses an alphabet with no confusable character', () => {
    expect(CODE_ALPHABET).not.toMatch(/[ILOU]/)
  })

  it('is not derived from the attempt, the learner or the date', () => {
    // A code is 20 characters over 32 symbols, so it contains any single digit about 47% of the
    // time. Checking for '7' or '2026' in it is a coin flip, not a property. Pin the randomness
    // instead: with the same bytes, changing the attempt, the issuer and the clock must not move
    // the code; changing the bytes must.
    const random = Uint8Array.from({ length: 16 }, (_, i) => (i * 37 + 11) & 255)
    const base = issued({ random }).code
    expect(base).toBe(encodeVerificationCode(random))
    expect(issued({ random, attemptId: 8, issuedBy: 'owner-2', nowMs: T0 + 86_400_000 }).code).toBe(
      base,
    )
    expect(issued({ random: randomBytes(16) }).code).not.toBe(base)
  })

  it('needs real randomness, not a short buffer', () => {
    expect(() => encodeVerificationCode(new Uint8Array(4))).toThrow(/16 random bytes/)
    // 15 is the boundary the guard actually has to refuse: a `<` that became `<=` would still pass
    // the four-byte case above and quietly accept a buffer that cannot fill 100 bits.
    expect(() => encodeVerificationCode(new Uint8Array(15))).toThrow(/16 random bytes/)
    expect(encodeVerificationCode(new Uint8Array(16))).toHaveLength(20)
  })

  it('folds what a person mistypes and prints in readable groups', () => {
    expect(normalizeVerificationCode('4f7q-o2i9 x')).toBe('4F7Q0219X')
    expect(formatVerificationCode('4F7Q2M9XABCD')).toBe('4F7Q-2M9X-ABCD')
    expect(isWellFormedCode(normalizeVerificationCode('nope'))).toBe(false)
  })
})

describe('ARE-329 and ARE-486 issuing', () => {
  it('freezes the stored score with its denominator', () => {
    const certificate = issued()
    expect(certificate.attestation).toMatchObject({
      points: 38,
      maxPoints: 40,
      fraction: 0.95,
      rule: 'single_sitting',
      issuerName: 'Cairo Study Group',
      issuedAtMs: T0,
    })
    expect(certificate.state).toBe('issued')
  })

  it('refuses a sitting that is still running', () => {
    const result = issueCertificate({
      attemptId: 7,
      attemptStatus: 'running',
      workspaceId: 'local',
      issuerName: 'x',
      examNameEn: 'e',
      examNameAr: 'ه',
      score: null,
      passed: null,
      rule: 'single_sitting',
      requirePassed: true,
      random: randomBytes(16),
      issuedBy: 'owner-1',
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'sitting_open' })
  })

  it('refuses an attempt with no stored score', () => {
    const result = issueCertificate({
      attemptId: 7,
      attemptStatus: 'submitted',
      workspaceId: 'local',
      issuerName: 'x',
      examNameEn: 'e',
      examNameAr: 'ه',
      score: null,
      passed: true,
      rule: 'single_sitting',
      requirePassed: true,
      random: randomBytes(16),
      issuedBy: 'owner-1',
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'no_score' })
  })

  it('refuses a paper it did not pass when the issuer requires a pass', () => {
    const result = issueCertificate({
      attemptId: 7,
      attemptStatus: 'submitted',
      workspaceId: 'local',
      issuerName: 'x',
      examNameEn: 'e',
      examNameAr: 'ه',
      score: { points: 10, maxPoints: 40, fraction: 0.25 },
      passed: false,
      rule: 'single_sitting',
      requirePassed: true,
      random: randomBytes(16),
      issuedBy: 'owner-1',
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'not_passed' })
  })

  it('refuses an issuer with no public name', () => {
    const result = issueCertificate({
      attemptId: 7,
      attemptStatus: 'submitted',
      workspaceId: 'local',
      issuerName: '  ',
      examNameEn: 'e',
      examNameAr: 'ه',
      score: { points: 38, maxPoints: 40, fraction: 0.95 },
      passed: true,
      rule: 'single_sitting',
      requirePassed: false,
      random: randomBytes(16),
      issuedBy: 'owner-1',
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'no_issuer' })
  })
})

describe('ARE-487 and ARE-489 the public check', () => {
  it('answers valid with the attestation and the limits statement', () => {
    const answer = verificationAnswer(issued())
    expect(answer.state).toBe('valid')
    if (answer.state !== 'valid') return
    expect(answer.attestation.maxPoints).toBe(40)
    expect(answer.limits).toBe('issuer_record_only')
  })

  it('answers not_valid for an unknown code, and nothing else', () => {
    expect(verificationAnswer(null)).toEqual({ state: 'not_valid' })
  })

  it('answers revoked with its date and reason class only', () => {
    const revoked = revokeCertificate(issued(), 'score_changed', T0 + 5)
    const answer = verificationAnswer(revoked)
    expect(answer).toEqual({
      state: 'revoked',
      revokedAtMs: T0 + 5,
      revocationClass: 'score_changed',
    })
    expect(JSON.stringify(answer)).not.toContain('Cairo')
  })

  it('leaks no learner, workspace or attempt, whatever the input carries', () => {
    const certificate = issued()
    const answer = publicVerificationBody(
      verificationAnswer({
        ...certificate,
        attestation: {
          ...certificate.attestation,
          // A caller that tries to smuggle a name through the attestation.
          holderName: 'A Learner',
        } as ExamCertificate['attestation'],
      }),
    )
    const text = JSON.stringify(answer)
    expect(text).not.toContain('A Learner')
    expect(text).not.toContain('"local"')
    expect(text).not.toContain('attemptId')
    expect(text).not.toContain('workspaceId')
    expect(Object.keys(answer).sort()).toEqual(['attestation', 'limits', 'state'])
  })

  it('is idempotent on revocation: the first reason and date stand', () => {
    const once = revokeCertificate(issued(), 'score_changed', T0 + 5)
    const twice = revokeCertificate(once, 'issuer_revoked', T0 + 9)
    expect(twice.revokedAtMs).toBe(T0 + 5)
    expect(twice.revocationClass).toBe('score_changed')
  })
})

describe('ARE-486 rule 4 and ARE-556: a dispute that moved the score revokes', () => {
  const decision = (over: Partial<DisputeDecision>): DisputeDecision => ({
    outcome: 'upheld',
    credit: 1,
    creditBefore: 0,
    reason: 'key was wrong',
    decidedBy: 'grader-1',
    role: 'grader',
    decidedAt: T0,
    resultVersionBefore: 1,
    resultVersionAfter: 2,
    ...over,
  })

  it('revokes on a decision that moved credit', () => {
    expect(revocationForDecision(decision({}))).toBe('score_changed')
  })

  it('revokes nothing on a rejection or on a decision that moved no credit', () => {
    expect(revocationForDecision(decision({ outcome: 'rejected', credit: 0 }))).toBeNull()
    expect(revocationForDecision(decision({ credit: 0 }))).toBeNull()
    expect(revocationForDecision(null)).toBeNull()
  })
})
