/**
 * Importing members in bulk (CSV-001 and CSV-002, spec 15.35).
 *
 * A stated file shape, a dry run that classifies every row before anything sends,
 * and a real run that reports per row and never half-sends one.
 *
 * The rules this module holds:
 *
 * - The file shape is stated with an example, and a pasted list follows the same
 *   rules (CSV-001 rule 1).
 * - The dry run classifies every row: would invite, already a member, already
 *   invited, invalid address, unknown role, with rows and counts shown (rule 2), and
 *   it checks the seat rule against the would-invite count and says the number that
 *   fits (rule 3).
 * - Role names match the workspace's own roles, case-folded and trimmed; an unknown
 *   role is a row error rather than a silent promotion, and an empty role takes the
 *   stated least-privilege default (rule 4).
 * - The dry run creates nothing and is idempotent (rule 5).
 * - The real run creates exactly the invitation a hand-sent invite would, processes
 *   rows independently, and each row is atomic (CSV-002).
 */

export const IMPORT_FILE_EXAMPLE = 'address,role\nsam@example.com,member\n'

export const IMPORT_DEFAULT_ROLE = 'member'

export const IMPORT_ROW_CLASSES = [
  'would_invite',
  'already_member',
  'already_invited',
  'invalid_address',
  'unknown_role',
] as const
export type ImportRowClass = (typeof IMPORT_ROW_CLASSES)[number]

export interface ImportRowResult {
  line: number
  address: string
  role: string | null
  rowClass: ImportRowClass
  detail: string
}

const ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** CSV-001 rules 1 to 5: the dry run, which creates nothing and classifies every row. */
export function dryRunImport(input: {
  rows: readonly string[]
  workspaceRoles: readonly string[]
  memberAddresses: readonly string[]
  invitedAddresses: readonly string[]
  seatsRemaining: number | null
}): {
  rows: ImportRowResult[]
  counts: Record<ImportRowClass, number>
  wouldInvite: number
  /**
   * Echoed so a caller can say the seat sentence in its reader's language (#7903). The sentence
   * itself stays below for the callers that print it.
   */
  seatsRemaining: number | null
  seatNote: string
  createsNothing: true
} {
  const roles = input.workspaceRoles.map((r) => r.toLowerCase())
  const members = new Set(input.memberAddresses.map((a) => a.toLowerCase()))
  const invited = new Set(input.invitedAddresses.map((a) => a.toLowerCase()))
  const results: ImportRowResult[] = input.rows.map((raw, index) => {
    const [rawAddress = '', rawRole = ''] = raw.split(',').map((p) => p.trim())
    const address = rawAddress.toLowerCase()
    const role = rawRole === '' ? IMPORT_DEFAULT_ROLE : rawRole.toLowerCase()
    const base = { line: index + 1, address, role }
    if (!ADDRESS.test(address)) {
      return { ...base, rowClass: 'invalid_address', detail: 'This is not an email address.' }
    }
    if (!roles.includes(role)) {
      return {
        ...base,
        rowClass: 'unknown_role',
        detail: `This workspace has no role called ${role}. It is not defaulted to a more powerful one.`,
      }
    }
    if (members.has(address)) {
      return { ...base, rowClass: 'already_member', detail: 'Already a member of this workspace.' }
    }
    if (invited.has(address)) {
      return {
        ...base,
        rowClass: 'already_invited',
        detail: 'Already invited and not yet accepted.',
      }
    }
    return { ...base, rowClass: 'would_invite', detail: 'Will be invited with this role.' }
  })
  const counts: Record<ImportRowClass, number> = {
    would_invite: 0,
    already_member: 0,
    already_invited: 0,
    invalid_address: 0,
    unknown_role: 0,
  }
  for (const row of results) counts[row.rowClass] += 1
  const seatNote =
    input.seatsRemaining === null
      ? 'This plan has no seat limit.'
      : counts.would_invite <= input.seatsRemaining
        ? `All ${counts.would_invite} invitations fit the remaining seats.`
        : `Only ${input.seatsRemaining} of the ${counts.would_invite} rows fit the seats left on this plan. The rest would be refused, not silently dropped.`
  return {
    rows: results,
    counts,
    wouldInvite: counts.would_invite,
    seatsRemaining: input.seatsRemaining,
    seatNote,
    createsNothing: true,
  }
}

/** CSV-002: the real run, per row, independent, and atomic within a row. */
export function runImport(input: {
  dryRun: ReturnType<typeof dryRunImport>
  send: (
    address: string,
    role: string,
  ) => { ok: boolean; invitationId: string | null; reason: string }
}): {
  sent: { address: string; invitationId: string }[]
  failed: { address: string; reason: string }[]
  skipped: number
} {
  const sent: { address: string; invitationId: string }[] = []
  const failed: { address: string; reason: string }[] = []
  let skipped = 0
  for (const row of input.dryRun.rows) {
    if (row.rowClass !== 'would_invite' || row.role === null) {
      skipped += 1
      continue
    }
    const result = input.send(row.address, row.role)
    if (result.ok && result.invitationId)
      sent.push({ address: row.address, invitationId: result.invitationId })
    else failed.push({ address: row.address, reason: result.reason })
  }
  return { sent, failed, skipped }
}
