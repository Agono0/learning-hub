import { describe, expect, it } from 'vitest'
import { ROOM_CODE_ALPHABET } from '../src/online/index'
import {
  CERT_ALPHABET,
  CERT_BODY_LENGTH,
  CHECK_DISCLAIMER,
  checkCertificateCode,
  deleteWarning,
  issueCertificate,
  lookupAllowed,
  newCertificateCode,
  printableFields,
  publicCheck,
  reissueCertificate,
  revokeCertificate,
  shouldReissue,
  type CertificateRow,
  type CertificateSnapshot,
} from '../src/courses/certificates'

const snap = (contentVersion = 1): CertificateSnapshot => ({
  title: 'Algebra',
  hours: 12,
  examScore: 0.9,
  ruleVersion: 1,
  contentVersion,
})
const base = {
  courseId: 1,
  eligible: true,
  missing: [],
  retired: false,
  completedBeforeRetirement: false,
  snapshot: snap(),
  now: '2026-01-01T00:00:00Z',
  code: 'LH-AAAAA-BBBBBC',
}
const issued = (): CertificateRow => {
  const r = issueCertificate(null, base)
  if (!r.ok) throw new Error('x')
  return r.row
}

describe('code', () => {
  const rnd = (seed: number) => {
    let s = seed
    return Array.from({ length: CERT_BODY_LENGTH }, () => {
      s = (s * 1103515245 + 12345) % 2147483648
      return s
    })
  }
  it('generates 1000 unique codes with no look-alike characters', () => {
    const codes = new Set<string>()
    for (let i = 1; i <= 1000; i++) codes.add(newCertificateCode(rnd(i * 7919)))
    expect(codes.size).toBe(1000)
    for (const c of codes) expect(/[01ILO]/.test(c.replace('LH-', ''))).toBe(false)
    expect([...CERT_ALPHABET].sort()).toEqual([...ROOM_CODE_ALPHABET].sort())
  })
  it('detects a typo with the check character and rejects a partial code', () => {
    const code = newCertificateCode(rnd(42))
    expect(checkCertificateCode(code)).toBe('valid')
    const swapped = code.slice(0, 3) + (code[3] === 'A' ? 'B' : 'A') + code.slice(4)
    expect(checkCertificateCode(swapped)).toBe('bad_check')
    expect(checkCertificateCode(code.slice(0, 8))).toBe('malformed')
    expect(checkCertificateCode(`  ${code.toLowerCase()} `)).toBe('valid')
  })
  it('still reads a shipped code as legacy', () => {
    expect(checkCertificateCode('LH-7K3M-QX9D')).toBe('legacy')
  })
  it('refuses a wrong random length', () => {
    expect(() => newCertificateCode([1, 2])).toThrow()
  })
})

describe('issue and re-issue', () => {
  it('issues once and a second issue returns the same row and code', () => {
    const first = issueCertificate(null, base)
    expect(first).toMatchObject({ ok: true, created: true })
    if (!first.ok) return
    const second = issueCertificate(first.row, { ...base, code: 'LH-ZZZZZ-ZZZZZZ' })
    expect(second).toMatchObject({ ok: true, created: false })
    expect(second.ok && second.row.code).toBe(first.row.code)
  })
  it('refuses when not eligible or retired before completion', () => {
    expect(
      issueCertificate(null, { ...base, eligible: false, missing: ['Take the final exam'] }),
    ).toEqual({
      ok: false,
      error: { code: 'not_eligible', missing: ['Take the final exam'] },
    })
    expect(issueCertificate(null, { ...base, retired: true })).toEqual({
      ok: false,
      error: { code: 'course_retired_before_completion' },
    })
    expect(
      issueCertificate(null, { ...base, retired: true, completedBeforeRetirement: true }).ok,
    ).toBe(true)
  })
  it('re-issues with the same code only after an audit passes and keeps history', () => {
    const row = issued()
    const refused = reissueCertificate(row, {
      auditPassed: false,
      snapshot: snap(2),
      now: '2026-02-01T00:00:00Z',
    })
    expect(refused.ok).toBe(false)
    expect(refused.row).toBe(row)
    const ok = reissueCertificate(row, {
      auditPassed: true,
      snapshot: snap(2),
      now: '2026-02-01T00:00:00Z',
    })
    expect(ok.ok && ok.row.code).toBe(row.code)
    expect(ok.ok && ok.row.history).toHaveLength(1)
    expect(ok.ok && ok.row.snapshot.contentVersion).toBe(2)
  })
  it('re-issues on a content version change and not on an edit', () => {
    expect(shouldReissue(issued(), 1)).toBe(false)
    expect(shouldReissue(issued(), 2)).toBe(true)
  })
})

describe('revoke and public check', () => {
  const valid = () => {
    const code = newCertificateCode([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    return { ...issued(), code }
  }
  it('revokes with a fixed reason, only by the current owner, and never twice', () => {
    const row = valid()
    const args = { reason: 'issued_in_error', note: 'typo', by: 'o', currentOwner: 'o', now: 'n' }
    expect(revokeCertificate(row, { ...args, reason: 'whim' })).toEqual({
      ok: false,
      error: { code: 'bad_reason' },
    })
    expect(revokeCertificate(row, { ...args, by: 'x' })).toEqual({
      ok: false,
      error: { code: 'not_owner', currentOwner: 'o' },
    })
    const done = revokeCertificate(row, args)
    expect(done.ok && done.row.state).toBe('revoked')
    if (done.ok) {
      expect(revokeCertificate(done.row, args)).toEqual({
        ok: false,
        error: { code: 'already_revoked' },
      })
      expect(
        reissueCertificate(done.row, { auditPassed: true, snapshot: snap(), now: 'n' }).ok,
      ).toBe(false)
    }
  })
  it('shows the public check without score or reason, and a revoked code stays revoked', () => {
    const row = valid()
    const found = publicCheck(row.code, [row], () => 'Sam')
    expect(found).toMatchObject({
      found: true,
      state: 'issued',
      courseTitle: 'Algebra',
      holderName: 'Sam',
    })
    expect(found.note).toBe(CHECK_DISCLAIMER)
    expect(JSON.stringify(found)).not.toContain('0.9')
    expect(publicCheck(row.code, [row], () => null)).not.toHaveProperty('holderName')
    const rev = revokeCertificate(row, {
      reason: 'course_withdrawn',
      note: 'secret',
      by: 'o',
      currentOwner: 'o',
      now: 'n',
    })
    if (!rev.ok) throw new Error('x')
    const check = publicCheck(row.code, [rev.row], () => 'Sam')
    expect(check).toEqual({ found: true, state: 'revoked', courseTitle: 'Algebra' })
    expect(publicCheck('LH-AAAAA', [row], () => null)).toEqual({ found: false })
  })
  it('prints a score only when the learner includes it', () => {
    const row = issued()
    expect(printableFields(row, false)).not.toHaveProperty('score')
    expect(printableFields(row, true).score).toBe(0.9)
  })
  it('warns on delete only when a certificate exists, and rate limits lookups', () => {
    expect(deleteWarning(false)).toBeNull()
    expect(deleteWarning(true)).toContain('will be lost')
    const hits = Array.from({ length: 10 }, (_, i) => i)
    expect(lookupAllowed(hits, 1000).allowed).toBe(false)
    expect(lookupAllowed(hits, 1000).message).toContain('10 per minute')
    expect(lookupAllowed(hits, 100_000).allowed).toBe(true)
  })
})
