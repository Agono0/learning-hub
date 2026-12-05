/**
 * Group turn in (spec 09 COL-1082). A shared page counts for every member on it at the moment of
 * turn in. A member added afterwards is not on that list, any member may turn in for the group,
 * and only one group submission counts. A teacher may split the credit by hand.
 */
export interface GroupTurnIn {
  memberIds: string[]
  capturedAtMs: number
}

/** The members a group turn in counts for: everyone on the page right now. */
export function groupMembersAtTurnIn(memberIds: readonly string[], nowMs: number): GroupTurnIn {
  return { memberIds: [...new Set(memberIds)], capturedAtMs: nowMs }
}

/** A member who joined after the turn in is not on its list. */
export function listsLaterMember(turnIn: GroupTurnIn, joinedAtMs: number): boolean {
  return joinedAtMs <= turnIn.capturedAtMs
}

export function memberOnTurnIn(turnIn: GroupTurnIn, memberId: string): boolean {
  return turnIn.memberIds.includes(memberId)
}

/** Only one group submission counts, however many members turned in. */
export function countingSubmissions(states: readonly string[]): number {
  return states.includes('turned_in') ? 1 : 0
}

export type SplitProblem = 'split.members' | 'split.weights'

export interface CreditShare {
  memberId: string
  share: number
}

/** A teacher's hand split of the credit, normalised over the group's members. */
export function splitCredit(input: {
  memberIds: readonly string[]
  weights: Record<string, number>
}): { ok: true; shares: CreditShare[] } | { ok: false; problem: SplitProblem } {
  const members = [...new Set(input.memberIds)]
  const keys = Object.keys(input.weights)
  if (keys.length === 0) return { ok: false, problem: 'split.members' }
  for (const key of keys) if (!members.includes(key)) return { ok: false, problem: 'split.members' }
  for (const member of members) {
    const weight = input.weights[member]
    if (weight === undefined) return { ok: false, problem: 'split.members' }
    if (!Number.isFinite(weight) || weight < 0) return { ok: false, problem: 'split.weights' }
  }
  const total = members.reduce((sum, member) => sum + input.weights[member], 0)
  if (total <= 0) return { ok: false, problem: 'split.weights' }
  return {
    ok: true,
    shares: members.map((memberId) => ({
      memberId,
      share: Math.round((input.weights[memberId] / total) * 10_000) / 10_000,
    })),
  }
}
