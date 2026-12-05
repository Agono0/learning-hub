/**
 * Leaving a group (spec SOC-1606). Pure rules: the sole leader cannot leave, what stays and what
 * goes is listed in one line, and a person rejoins only through a new invite or approval.
 */
import type { GroupRole } from './requests'

export interface Member {
  userId: string
  role: GroupRole
  leftAt: number | null
}

export type LeaveError = { code: 'not_a_member' } | { code: 'sole_leader'; mustNameSuccessor: true }

/** Members still in the group. */
export function currentMembers(members: Member[]): Member[] {
  return members.filter((m) => m.leftAt === null)
}

export function canLeave(members: Member[], userId: string): LeaveError | null {
  const current = currentMembers(members)
  const me = current.find((m) => m.userId === userId)
  if (!me) return { code: 'not_a_member' }
  const leaders = current.filter((m) => m.role === 'leader')
  if (me.role === 'leader' && leaders.length === 1) {
    return { code: 'sole_leader', mustNameSuccessor: true }
  }
  return null
}

/** Marks the person as left. The row stays so history is kept, but access ends. */
export function leaveGroup(
  members: Member[],
  userId: string,
  now: number,
  successorId?: string,
): { ok: true; members: Member[] } | { ok: false; error: LeaveError } {
  let list = members
  const err = canLeave(list, userId)
  if (err && err.code === 'sole_leader' && successorId) {
    const succ = currentMembers(list).find((m) => m.userId === successorId && m.userId !== userId)
    if (succ) {
      list = list.map((m) => (m.userId === successorId ? { ...m, role: 'leader' as const } : m))
    } else {
      return { ok: false, error: err }
    }
  } else if (err) {
    return { ok: false, error: err }
  }
  return {
    ok: true,
    members: list.map((m) =>
      m.userId === userId && m.leftAt === null ? { ...m, leftAt: now } : m,
    ),
  }
}

/** Access to group rooms, decks, events and plan shares ends on the next request after leaving. */
export function hasGroupAccess(members: Member[], userId: string): boolean {
  return currentMembers(members).some((m) => m.userId === userId)
}

/** The single line shown before leaving: what stays and what goes. */
export function leaveSummary(): { stays: string[]; goes: string[] } {
  return {
    stays: [
      'Content you shared to the group stays in the group.',
      'Copies you made for yourself stay yours.',
      'Points and badges you earned are unaffected.',
    ],
    goes: ['Your access to the group rooms, decks, events and plan shares.'],
  }
}

/** Rejoining needs a new invite or approval. Nothing about a past membership is used. */
export function canRejoinWithoutInvite(): false {
  return false
}
