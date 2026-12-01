/**
 * The member roster as a CSV (MEX-001, MEX-002).
 *
 * A roster is an administrative document, not a report card: name, email, role, status and
 * two dates. No activity, no usage, no device facts (the exclusion list lives in rules.ts).
 * Pending invitations are rows marked `pending`, because a headcount that leaves out the
 * invited lies by omission (MEX-001 rule 2).
 *
 * The first lines name the workspace, the export date and who made it, so the file stands
 * alone once it leaves the app (MEX-001 rule 3). Those lines start with `#`; a spreadsheet
 * shows them as text and a script skips them by that prefix.
 */
import { toCsv, withBom } from '../export/csv'
import { ROSTER_COLUMNS } from './rules'

export interface RosterMember {
  id: string
  email: string
  displayName: string
  role: string
  state: 'active' | 'invited' | 'suspended' | 'deleted'
  joinedAt: string | null
  pendingInvite?: { invitedAt: string } | null
}

export interface RosterInvite {
  email: string
  role: string
  invitedAt: string
}

export interface RosterInput {
  workspaceName: string
  /** ISO timestamp of the run. */
  exportedAt: string
  /** The exporting member's display name. */
  exportedBy: string
  members: readonly RosterMember[]
  /** Invitations that no member row stands for yet. */
  invites: readonly RosterInvite[]
}

/** Date part of an ISO timestamp, or an empty cell. Dates only: a roster has no clock times. */
function dateOnly(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : ''
}

/**
 * Who sees what (MEX-001 rule 5): owners and admins get the whole roster, anybody else gets
 * their own row and nothing about the rest. Returns the rows the viewer may export.
 */
export function scopeRoster(
  viewer: { id: string; role: string },
  members: readonly RosterMember[],
  invites: readonly RosterInvite[],
): { members: RosterMember[]; invites: RosterInvite[] } {
  if (viewer.role === 'owner' || viewer.role === 'admin') {
    return { members: [...members], invites: [...invites] }
  }
  return { members: members.filter((m) => m.id === viewer.id), invites: [] }
}

/** Build the roster CSV, with its BOM so Excel reads Arabic names correctly. */
export function rosterCsv(input: RosterInput): string {
  const rows: unknown[][] = []
  for (const m of input.members) {
    rows.push([
      m.displayName,
      m.email,
      m.role,
      m.state === 'invited' ? 'pending' : m.state,
      dateOnly(m.joinedAt),
      dateOnly(m.pendingInvite?.invitedAt),
    ])
  }
  // Invitations whose address already has a member row are folded into that row above;
  // the rest are their own `pending` rows so the headcount is honest.
  const known = new Set(input.members.map((m) => m.email.toLowerCase()))
  for (const i of input.invites) {
    if (known.has(i.email.toLowerCase())) continue
    rows.push(['', i.email, i.role, 'pending', '', dateOnly(i.invitedAt)])
  }
  const lines = [
    `# workspace: ${input.workspaceName.replace(/[\r\n]+/g, ' ')}`,
    `# exported_at: ${input.exportedAt}`,
    `# exported_by: ${input.exportedBy.replace(/[\r\n]+/g, ' ')}`,
  ]
  return withBom(`${lines.join('\r\n')}\r\n${toCsv(ROSTER_COLUMNS, rows)}`)
}
