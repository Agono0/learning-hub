/**
 * Tax exemption claims (spec 15.45, TXE-001 rules 6 to 8): a filed claim is pending and invoices
 * keep their tax, a verified claim names the exemption on the next invoice's tax line, and nothing
 * outside the correction path changes an invoice issued before the verification.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { exemptionTaxLine } from '@learning-hub/core/billing/tax-exemption'
import { en as billingEn } from '../../core/src/i18n/catalogs/lanes/l20-billing'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  exemptionForInvoice,
  fileTaxExemptionClaim,
  listTaxExemptionClaims,
  recordTaxExemptionOutcome,
} from '../src/repos/tax-exemption-claims'
import { taxExemptionClaimsMigration } from '../src/migrations/618-tax-exemption-claims'

let db: LearningHubDB
/** A refusal carries a catalog key; this reads the English sentence the key stands for. */
const refusalText = (fn: () => unknown): string => {
  try {
    fn()
  } catch (e) {
    const key = (e as Error).message
    return billingEn[key as keyof typeof billingEn] ?? key
  }
  return ''
}

const ws = 'ws-txe'
const claim = {
  kind: 'nonprofit',
  authorityId: 'EG-NGO-4471',
  evidenceRef: 'vault://exemption.pdf',
}
const file = (extra: Partial<Parameters<typeof fileTaxExemptionClaim>[0]> = {}, now?: string) =>
  fileTaxExemptionClaim(
    { workspaceId: ws, actorId: 'member-1', actorIsOwner: true, claim, ...extra },
    { now },
  )

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'txe-')), 'db.sqlite') })
  setDb(db)
})

describe('TXE-001 filing', () => {
  it('stores the claim pending, and a pending claim leaves the invoice taxed (rule 6)', () => {
    const saved = file({}, '2026-12-01T00:00:00.000Z')
    expect(saved).toMatchObject({ ...claim, state: 'pending', verifiedAt: null })
    expect(exemptionForInvoice(ws, '2026-12-02T00:00:00.000Z')).toEqual({ state: 'none' })
    expect(
      exemptionTaxLine(exemptionForInvoice(ws, '2026-12-02T00:00:00.000Z')).namesExemption,
    ).toBe(false)
  })

  it('refuses a non-owner, a missing piece of evidence, and a second claim while one waits', () => {
    expect(refusalText(() => file({ actorIsOwner: false }))).toMatch(/^Only the owner files/)
    expect(() => file({ claim: { ...claim, evidenceRef: ' ' } })).toThrow(/evidence/)
    file()
    expect(() => file()).toThrow(/already waiting/)
    expect(listTaxExemptionClaims(ws)).toHaveLength(1)
  })
})

describe('TXE-001 the outcome', () => {
  it('names the exemption on the next invoice once verified (rule 7)', () => {
    const saved = file({}, '2026-12-01T00:00:00.000Z')
    const done = recordTaxExemptionOutcome(
      { workspaceId: ws, claimId: saved.id, verified: true, decidedBy: 'manual-review' },
      { now: '2026-12-03T00:00:00.000Z' },
    )
    expect(done).toMatchObject({ state: 'verified', verifiedAt: '2026-12-03T00:00:00.000Z' })
    const next = exemptionForInvoice(ws, '2026-12-04T00:00:00.000Z')
    expect(next).toEqual({ state: 'verified', kind: 'nonprofit' })
    expect(exemptionTaxLine(next)).toEqual({
      namesExemption: true,
      line: 'Tax exempt (nonprofit).',
    })
  })

  it('never reaches back to an invoice issued before the verification (rule 8)', () => {
    const saved = file({}, '2026-12-01T00:00:00.000Z')
    recordTaxExemptionOutcome(
      { workspaceId: ws, claimId: saved.id, verified: true, decidedBy: 'provider' },
      { now: '2026-12-03T00:00:00.000Z' },
    )
    expect(exemptionForInvoice(ws, '2026-12-02T23:59:59.000Z')).toEqual({ state: 'none' })
    expect(exemptionForInvoice(ws, '2026-12-01T00:00:00.000Z')).toEqual({ state: 'none' })
  })

  it('a rejected claim changes nothing, and only a pending claim takes an outcome', () => {
    const saved = file({}, '2026-12-01T00:00:00.000Z')
    const out = recordTaxExemptionOutcome(
      { workspaceId: ws, claimId: saved.id, verified: false, decidedBy: 'provider' },
      { now: '2026-12-02T00:00:00.000Z' },
    )
    expect(out).toMatchObject({ state: 'rejected', verifiedAt: null })
    expect(exemptionForInvoice(ws, '2026-12-05T00:00:00.000Z')).toEqual({ state: 'none' })
    expect(
      refusalText(() =>
        recordTaxExemptionOutcome({
          workspaceId: ws,
          claimId: saved.id,
          verified: true,
          decidedBy: 'provider',
        }),
      ),
    ).toMatch(/^Only a pending claim/)
    expect(() =>
      recordTaxExemptionOutcome({
        workspaceId: ws,
        claimId: 'txc_missing',
        verified: true,
        decidedBy: 'provider',
      }),
    ).toThrow(/no such claim/)
  })

  it('does not store the verdict reasoning: the table has no column for it', () => {
    const cols = (
      db as unknown as {
        $client: { prepare(s: string): { all(): { name: string }[] } }
      }
    ).$client
      .prepare('PRAGMA table_info(tax_exemption_claims)')
      .all()
      .map((c) => c.name)
    expect(cols).toEqual([
      'id',
      'workspace_id',
      'kind',
      'authority_id',
      'evidence_ref',
      'state',
      'verified_at',
      'created_at',
    ])
  })
})

describe('migration 618', () => {
  it('is number 618 and creates the table the spec names', () => {
    expect(taxExemptionClaimsMigration).toMatchObject({ id: 618, name: 'tax-exemption-claims' })
  })
})
