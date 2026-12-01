import { describe, expect, it } from 'vitest'
import {
  AGREEMENT_LATEST_VERSION,
  acceptAgreement,
  agreementRow,
  exportIncludesAgreement,
  signedCopy,
  type AgreementAcceptance,
} from '../src/admin/agreements'

const acceptance: AgreementAcceptance = {
  version: 4,
  versionDate: '2026-04-15',
  memberId: 'u1',
  memberName: 'Nadia',
  acceptedAt: '2026-06-01T09:00:00Z',
  workspaceName: 'Atlas Study',
}

describe('the data processing agreement (DPA-001 and DPA-002)', () => {
  it('shows version, member and time, and links that exact version', () => {
    const row = agreementRow(acceptance)
    expect(row.accepted).toBe(true)
    expect(row.line).toContain('Version 4')
    expect(row.line).toContain('Nadia')
    expect(row.line).toContain('2026-06-01T09:00:00Z')
    expect(row.versionLink).toBe('/legal/dpa/v4')
    expect(row.history.find((v) => v.version === AGREEMENT_LATEST_VERSION)?.isCurrent).toBe(true)
  })

  it('says so plainly when nothing has been accepted', () => {
    const row = agreementRow(null)
    expect(row.accepted).toBe(false)
    expect(row.versionLink).toBeNull()
    expect(row.line).toContain('No agreement version has been accepted')
  })

  it('writes acceptance once and never rewrites or re-attributes it', () => {
    const first = acceptAgreement({
      existing: null,
      version: 4,
      versionDate: '2026-04-15',
      memberId: 'u1',
      memberName: 'Nadia',
      acceptedAt: '2026-06-01T09:00:00Z',
      workspaceName: 'Atlas Study',
    })
    if (!first.ok) throw new Error(first.reason)
    expect(first.acceptance.memberId).toBe('u1')
    const second = acceptAgreement({
      existing: first.acceptance,
      version: 4,
      versionDate: '2026-04-15',
      memberId: 'u2',
      memberName: 'Omar',
      acceptedAt: '2026-06-02T09:00:00Z',
      workspaceName: 'Atlas Study',
    })
    expect(second.ok).toBe(false)
    if (second.ok) throw new Error('expected a refusal')
    expect(second.reason).toContain('not rewritten')
  })

  it('renders a signed copy from the same record, with a sortable filename', () => {
    const copy = signedCopy(acceptance)
    expect(copy.sameRecordAsRow).toBe(true)
    expect(copy.filename).toBe('dpa-atlas-study-v4-2026-06-01.txt')
    expect(copy.body).toContain('Workspace: Atlas Study')
    expect(copy.body).toContain('Accepted by: Nadia')
    expect(copy.body).toContain('proves this workspace accepted this version')
  })

  it('carries the record into the workspace export', () => {
    expect(exportIncludesAgreement(acceptance)).toEqual({
      included: true,
      entry: 'agreement/v4.json',
    })
    expect(exportIncludesAgreement(null).included).toBe(false)
  })
})
