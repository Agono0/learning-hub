/**
 * Three lines the billing modules were missing, taken from #945 and put beside main's own functions
 * (PON-001 rule 5, NUM-003 rules 3 and 4, TXE-003 rules 2, 3 and 5): the check that the mailed and
 * downloaded invoices agree on the buyer's reference, the ledger export's gap lines, and the
 * cross-reference a correction and its claim carry.
 */
import { describe, expect, it } from 'vitest'
import { referenceOnDocument, sameOnBothCopies } from '../src/billing/buyer-reference'
import { gapsInLedger } from '../src/billing/invoice-numbering'
import { crossReference } from '../src/billing/tax-exemption'

describe('the buyer reference on both copies', () => {
  it('says the two copies agree when they print the same value', () => {
    const stored = 'PO-4471'
    const mail = referenceOnDocument({ stored, copy: 'mail' })
    const download = referenceOnDocument({ stored, copy: 'download' })
    const check = sameOnBothCopies({ mail: mail.value, download: download.value })
    expect(check.identical).toBe(true)
    expect(check.line).toMatch(/same reference/)
  })

  it('refuses a reference that exists on one copy only', () => {
    const check = sameOnBothCopies({ mail: 'PO-4471', download: null })
    expect(check.identical).toBe(false)
    expect(check.line).toMatch(/exists nowhere/)
  })

  it('treats two cleared copies as identical', () => {
    expect(sameOnBothCopies({ mail: null, download: null }).identical).toBe(true)
  })
})

describe('the ledger gap lines', () => {
  it('writes one owner-visible line per gap, with its reason', () => {
    const ledger = gapsInLedger({
      gaps: [
        { number: 'LH-2026-000014', reason: 'voided before issue' },
        { number: 'LH-2026-000021', reason: 'lawful erasure' },
      ],
    })
    expect(ledger.ownerVisible).toBe(true)
    expect(ledger.lines).toEqual([
      'LH-2026-000014: gap, voided before issue',
      'LH-2026-000021: gap, lawful erasure',
    ])
  })

  it('writes nothing when no number is missing', () => {
    expect(gapsInLedger({ gaps: [] }).lines).toEqual([])
  })
})

describe('the correction cross-reference', () => {
  it('points the claim at its corrections and each correction back at the claim', () => {
    const ref = crossReference({ claimId: 'claim-9', correctionIds: ['corr-1', 'corr-2'] })
    expect(ref.fromClaim).toEqual(['corr-1', 'corr-2'])
    expect(ref.fromCorrection).toBe('claim-9')
    expect(ref.keptUnder).toBe('billing retention')
  })

  it('keeps a claim with no corrections as its own record', () => {
    const ref = crossReference({ claimId: 'claim-9', correctionIds: [] })
    expect(ref.fromClaim).toEqual([])
    expect(ref.fromCorrection).toBe('claim-9')
  })
})
