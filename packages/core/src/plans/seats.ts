/**
 * Seat counting (ENT-004, spec 15.2).
 *
 * Who counts as a billable seat is ONE function, not a query scattered
 * through the code, so the usage screen, the refusal and the invoice all
 * read the same answer (rule 1, PLN-020). Which roles count sits in one
 * table ({@link BILLABLE_ROLES}) so a new role cannot ship without a row
 * (rule 10).
 *
 * This slice ships the function and its table test. The app has no members
 * table yet (membership is the ADM/PRM surface), so callers pass subjects in;
 * wiring to live membership is documented as a follow-up, not faked.
 */

/** Roles the product knows. The billable flag lives next to the role (rule 2). */
export const BILLABLE_ROLES = [
  { role: 'owner', billable: true },
  { role: 'admin', billable: true },
  { role: 'member', billable: true },
  { role: 'viewer', billable: false },
  // ADX-002's built-in set (bundle 9 slice 9g): an editor is a full member
  // and bills like one; a commenter uses shared content and bills like a
  // member. Guests and viewers stay free (rules 2 and 3).
  { role: 'editor', billable: true },
  { role: 'commenter', billable: true },
] as const

export type KnownRole = (typeof BILLABLE_ROLES)[number]['role']

export interface SeatSubject {
  /** Stable subject id, used only to key the breakdown. */
  id: string
  role: string
  /** A guest with access to a single page never counts (rule 3, PRM-005). */
  guest: boolean
  /** A pending invite counts only once accepted (rule 4). */
  inviteAccepted: boolean
  /** A suspended member still counts; the seat is reserved (rule 7). */
  suspended: boolean
  /** A removed member stops counting at removal (rule 6). */
  removed: boolean
}

export interface SeatBreakdownRow {
  id: string
  counts: boolean
  reason: string
}

export interface SeatCount {
  count: number
  breakdown: SeatBreakdownRow[]
}

function billableRole(role: string): boolean | null {
  const row = BILLABLE_ROLES.find((entry) => entry.role === role)
  return row ? row.billable : null
}

/**
 * Count the billable seats in a subject list.
 *
 * An unknown role is a loud error, not a silent non-count: the table test
 * over every role exists so this never ships a guess (rule 10). The count
 * and the breakdown are computed in one pass, so they always agree (rule 8).
 */
export function countSeats(subjects: readonly SeatSubject[]): SeatCount {
  const breakdown: SeatBreakdownRow[] = []
  let count = 0
  for (const subject of subjects) {
    const billable = billableRole(subject.role)
    if (billable === null) {
      throw new Error(`countSeats: unknown role "${subject.role}" has no row in BILLABLE_ROLES`)
    }
    let counts = billable
    let reason = billable
      ? `${subject.role} is a billable role`
      : `${subject.role} is not a billable role`
    if (subject.removed) {
      counts = false
      reason = 'removed members stop counting at removal'
    } else if (subject.guest) {
      counts = false
      reason = 'a single-page guest is not a seat'
    } else if (!subject.inviteAccepted) {
      counts = false
      reason = 'a pending invite counts only once accepted'
    } else if (subject.suspended && counts) {
      reason = 'suspended members still count; the seat is reserved'
    }
    if (counts) count += 1
    breakdown.push({ id: subject.id, counts, reason })
  }
  return { count, breakdown }
}

/**
 * Compare our count with the billing system's and say when they disagree.
 * A mismatch is surfaced with both numbers, never silently reconciled (rule 9).
 */
export function seatMismatch(
  ours: number,
  billing: number,
): { mismatch: boolean; ours: number; billing: number } {
  return { mismatch: ours !== billing, ours, billing }
}
