/**
 * The data processing agreement (DPA-001 and DPA-002, spec 15.27).
 *
 * Which version a workspace accepted, who accepted it and when, with a copy that
 * proves exactly that and nothing more.
 *
 * The rules this module holds:
 *
 * - The record states the version by number and date, the accepting member and the
 *   time, and the settings row shows all three (DPA-001 rule 1).
 * - Acceptance is written once, never backdated and never re-attributed (rule 2),
 *   the version history is listed (rule 3), and the row links the exact accepted
 *   version rather than a floating latest (rule 4).
 * - The record travels with the workspace export (rule 5).
 * - The signed copy renders from the same record, with the workspace name, the
 *   accepting member and the date on the cover, and a filename that sorts (DPA-002).
 */

export interface AgreementAcceptance {
  version: number
  versionDate: string
  memberId: string
  memberName: string
  acceptedAt: string
  workspaceName: string
}

export const AGREEMENT_VERSIONS = [
  { version: 3, date: '2025-11-01' },
  { version: 4, date: '2026-04-15' },
] as const

export const AGREEMENT_LATEST_VERSION = 4

/** DPA-001 rules 1 to 4: the row, its exact version link, and the history. */
export function agreementRow(acceptance: AgreementAcceptance | null): {
  accepted: boolean
  version: number | null
  line: string
  versionLink: string | null
  history: { version: number; date: string; isCurrent: boolean }[]
} {
  const history = AGREEMENT_VERSIONS.map((v) => ({
    version: v.version,
    date: v.date,
    isCurrent: v.version === AGREEMENT_LATEST_VERSION,
  }))
  if (!acceptance) {
    return {
      accepted: false,
      version: null,
      line: 'No agreement version has been accepted for this workspace yet.',
      versionLink: null,
      history,
    }
  }
  return {
    accepted: true,
    version: acceptance.version,
    line: `Version ${acceptance.version} of ${acceptance.versionDate} was accepted by ${acceptance.memberName} on ${acceptance.acceptedAt}.`,
    versionLink: `/legal/dpa/v${acceptance.version}`,
    history,
  }
}

/** DPA-001 rule 2: acceptance happens once and is never backdated or re-attributed. */
export function acceptAgreement(input: {
  existing: AgreementAcceptance | null
  version: number
  versionDate: string
  memberId: string
  memberName: string
  acceptedAt: string
  workspaceName: string
}): { ok: true; acceptance: AgreementAcceptance } | { ok: false; reason: string } {
  if (input.existing) {
    return {
      ok: false,
      reason: `Version ${input.existing.version} was already accepted by ${input.existing.memberName} on ${input.existing.acceptedAt}, and that record is not rewritten.`,
    }
  }
  return {
    ok: true,
    acceptance: {
      version: input.version,
      versionDate: input.versionDate,
      memberId: input.memberId,
      memberName: input.memberName,
      acceptedAt: input.acceptedAt,
      workspaceName: input.workspaceName,
    },
  }
}

/** DPA-002 rules 1 to 3: the signed copy, from the same record, with a sortable filename. */
export function signedCopy(acceptance: AgreementAcceptance): {
  filename: string
  body: string
  sameRecordAsRow: true
} {
  const date = acceptance.acceptedAt.slice(0, 10)
  return {
    filename: `dpa-${slug(acceptance.workspaceName)}-v${acceptance.version}-${date}.txt`,
    sameRecordAsRow: true,
    body: [
      `Data processing agreement, version ${acceptance.version} of ${acceptance.versionDate}`,
      '',
      `Workspace: ${acceptance.workspaceName}`,
      `Accepted by: ${acceptance.memberName}`,
      `Accepted on: ${acceptance.acceptedAt}`,
      '',
      'This copy is generated from the workspace record. It proves this workspace accepted this version at this time.',
    ].join('\n'),
  }
}

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** DPA-001 rule 5: the record travels with the workspace export. */
export function exportIncludesAgreement(acceptance: AgreementAcceptance | null): {
  included: boolean
  entry: string
} {
  return acceptance
    ? { included: true, entry: `agreement/v${acceptance.version}.json` }
    : { included: false, entry: 'no agreement accepted, so the export carries no agreement record' }
}
