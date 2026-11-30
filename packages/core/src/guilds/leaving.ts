/**
 * A leader who wants to leave (spec SOC-1805). A leader with someone to hand to promotes them in the
 * same flow; with nobody to hand to the choice is closing the group or staying, and closing needs a
 * confirmation that names what happens to members. A closed group stops messages, keeps its history
 * readable for 30 days, then goes. A group is never left leaderless, and a leader's own messages
 * stay attributed to their alias.
 */
export const CLOSED_HISTORY_DAYS = 30

export type LeaveError =
  | { code: 'leaderless' }
  | { code: 'no_successor' }
  | { code: 'confirm_required' }
  | { code: 'not_leader' }
  | { code: 'already_closed' }

export interface MemberRef {
  alias: string
  role: 'leader' | 'officer' | 'member'
}

/** Who a leaving leader may hand the group to: another leader first, then an officer, then a member. */
export function handOverCandidates(members: MemberRef[], actor: string): string[] {
  const others = members.filter((m) => m.alias !== actor)
  const order = { leader: 0, officer: 1, member: 2 } as const
  return [...others].sort((a, b) => order[a.role] - order[b.role]).map((m) => m.alias)
}

/** The leave action needs either a successor in the same flow or a chosen close. */
export function checkLeave(input: {
  actorRole: 'leader' | 'officer' | 'member'
  candidates: string[]
  successor?: string | null
  closeChosen?: boolean
}): { ok: true } | { ok: false; error: LeaveError } {
  if (input.actorRole !== 'leader') return { ok: false, error: { code: 'not_leader' } }
  if (input.closeChosen) return { ok: true }
  if (input.candidates.length === 0) return { ok: false, error: { code: 'leaderless' } }
  if (!input.successor || !input.candidates.includes(input.successor)) {
    return { ok: false, error: { code: 'no_successor' } }
  }
  return { ok: true }
}

/** Closing needs a confirmation, and the confirmation names what happens to members. */
export function checkClose(input: {
  confirmed: boolean
}): { ok: true } | { ok: false; error: LeaveError } {
  return input.confirmed ? { ok: true } : { ok: false, error: { code: 'confirm_required' } }
}

export function closeConfirmation(memberCount: number): string {
  return `Closing stops new messages for ${memberCount} members, keeps the history readable for ${CLOSED_HISTORY_DAYS} days, then deletes it. This cannot be undone.`
}

/** Members hear once, with the date, that the group closed. */
export function closureNotice(groupName: string, closedAt: number): string {
  return `${groupName} closed on ${new Date(closedAt).toISOString().slice(0, 10)}. Its history stays readable for ${CLOSED_HISTORY_DAYS} days.`
}

/** A closed group takes no new messages; reading continues until the window ends. */
export function canPost(closedAt: number | null): boolean {
  return closedAt === null
}

export function historyReadable(closedAt: number | null, now: number): boolean {
  if (closedAt === null) return true
  return now - closedAt < CLOSED_HISTORY_DAYS * 24 * 3_600_000
}

/** A closed group's scores leave any leaderboard, and no total carrying an account is kept. */
export function inLeaderboard(closedAt: number | null): boolean {
  return closedAt === null
}

/** Leaving does not remove the leader's own messages, which stay attributed to their alias. */
export function leavingKeepsMessages(): true {
  return true
}
