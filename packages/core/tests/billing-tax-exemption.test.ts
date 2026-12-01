import { describe, expect, it } from 'vitest'
import {
  EXEMPTION_KINDS,
  REJECTION_REASONS,
  crossReference,
  expiry,
  fileClaim,
  invoiceTaxLine,
  reject,
  revoke,
  verify,
  type ExemptionClaim,
} from '../src/billing/tax-exemption'

function claim(over: Partial<ExemptionClaim> = {}): ExemptionClaim {
  return {
    id: 'txe-1',
    workspaceId: 'w1',
    kind: 'charity',
    authorityId: 'EG-CHARITY-9911',
    evidenceRef: 'certificate-2026.pdf',
    state: 'claimed',
    expiresAt: null,
    filedAt: '2026-06-01T00:00:00Z',
    verifiedAt: null,
    ...over,
  }
}

describe('tax exemption status (TXE-001 to TXE-003)', () => {
  it('files a claim with kind, identifier and evidence, and says pending means taxed', () => {
    const filed = fileClaim({
      workspaceId: 'w1',
      kind: 'charity',
      authorityId: 'EG-CHARITY-9911',
      evidenceRef: 'certificate-2026.pdf',
      expiresAt: null,
      filedAt: '2026-06-01T00:00:00Z',
    })
    expect(filed.ok).toBe(true)
    if (!filed.ok) throw new Error('expected a claim')
    expect(filed.claim.state).toBe('claimed')
    expect(filed.screen).toContain('invoices charge tax as usual')
    expect(EXEMPTION_KINDS).toContain('charity')
  })

  it('refuses an unknown kind and a claim without evidence', () => {
    expect(
      fileClaim({
        workspaceId: 'w1',
        kind: 'vibes',
        authorityId: 'X',
        evidenceRef: 'y',
        expiresAt: null,
        filedAt: '2026-06-01T00:00:00Z',
      }).ok,
    ).toBe(false)
    expect(
      fileClaim({
        workspaceId: 'w1',
        kind: 'charity',
        authorityId: 'X',
        evidenceRef: '  ',
        expiresAt: null,
        filedAt: '2026-06-01T00:00:00Z',
      }).ok,
    ).toBe(false)
  })

  it('applies a verified claim from the next invoice only', () => {
    const verified = verify({ claim: claim(), verifiedAt: '2026-06-03T00:00:00Z' })
    expect(verified.claim.state).toBe('verified')
    expect(verified.appliesFrom).toBe('next invoice')
    expect(verified.line).toContain('Earlier invoices change only through the correction path')
    expect(invoiceTaxLine({ claim: verified.claim, taxAmount: '140.00 EGP' }).namesExemption).toBe(
      true,
    )
    expect(invoiceTaxLine({ claim: verified.claim, taxAmount: '140.00 EGP' }).line).toContain(
      'EG-CHARITY-9911',
    )
    expect(invoiceTaxLine({ claim: claim(), taxAmount: '140.00 EGP' }).line).toBe('Tax: 140.00 EGP')
  })

  it('rejects with a plain reason class and lets the owner file again', () => {
    const rejected = reject({ claim: claim(), reasonClass: 'evidence insufficient' })
    expect(rejected.claim.state).toBe('rejected')
    expect(rejected.claim.reasonClass).toBe('evidence insufficient')
    expect(rejected.canFileAgain).toBe(true)
    expect(REJECTION_REASONS).toContain('evidence insufficient')
    const odd = reject({ claim: claim(), reasonClass: 'because' })
    expect(odd.claim.reasonClass).toBe('evidence insufficient')
  })

  it('shows expiry from the start, reminds before it, and applies the lapse forward', () => {
    const withExpiry = claim({ state: 'verified', expiresAt: '2026-07-01T00:00:00Z' })
    const soon = expiry({ claim: withExpiry, now: '2026-06-25T00:00:00Z', remindDaysAhead: 14 })
    expect(soon.reminder).toBe(true)
    expect(soon.line).toContain('in 6 days')
    const lapsed = expiry({ claim: withExpiry, now: '2026-07-02T00:00:00Z', remindDaysAhead: 14 })
    expect(lapsed.state).toBe('expired')
    expect(lapsed.line).toContain('Invoices after that date charge tax as usual')
    expect(
      expiry({ claim: claim(), now: '2026-07-02T00:00:00Z', remindDaysAhead: 14 }).line,
    ).toContain('no expiry date')
  })

  it('revokes a verified claim forward-only and keeps corrections as documents', () => {
    const revoked = revoke({
      claim: claim({ state: 'verified' }),
      reason: 'authority withdrew it',
      at: '2026-08-01T00:00:00Z',
    })
    expect(revoked.claim.state).toBe('revoked')
    expect(revoked.recalculatesPast).toBe(false)
    expect(revoked.line).toContain('past invoices change only through a correction document')
    expect(revoked.audit.reason).toBe('authority withdrew it')
  })

  it('cross-references the claim and the correction both ways', () => {
    const linked = crossReference({ claimId: 'txe-1', correctionIds: ['corr-9'] })
    expect(linked.fromClaim).toEqual(['corr-9'])
    expect(linked.fromCorrection).toBe('txe-1')
    expect(linked.keptUnder).toBe('billing retention')
  })
})
