/**
 * Self-demotion (spec 11 PRM-105).
 *
 * A person may lower their own role, and the workspace must never be left
 * without an owner or without an admin who can restore access (rules 1 and 2).
 * The change is immediate: the same request loses the members page (rule 3), and
 * only another owner or admin can put the role back (rule 4), which is why the
 * dialog has to say so before the person confirms (rule 5).
 */

/** Wider roles first, matching the capability order the rest of the workspace uses. */
const RANK: Record<string, number> = { owner: 4, admin: 3, editor: 2, commenter: 1, viewer: 0 }

export type SelfDemotionDecision =
  | { ok: true; audit: { action: 'member.self_demoted'; from: string; to: string } }
  | { ok: false; reason: string }

export function decideSelfDemotion(input: {
  actorId: string
  targetId: string
  currentRole: string
  newRole: string
  adminCount: number
  ownerCount: number
  /** True while an ownership transfer is open (PRM-001), which freezes the owner's own role. */
  transferPending?: boolean
}): SelfDemotionDecision {
  if (input.actorId !== input.targetId) {
    return {
      ok: false,
      reason: 'that is someone else’s role; change it from their row instead of your own',
    }
  }
  const from = RANK[input.currentRole]
  const to = RANK[input.newRole]
  if (from === undefined || to === undefined) {
    return {
      ok: false,
      reason: `unknown role "${to === undefined ? input.newRole : input.currentRole}"`,
    }
  }
  if (to === from) {
    return { ok: false, reason: 'that is already your role' }
  }
  if (to > from) {
    return {
      ok: false,
      reason: 'you cannot raise your own role; another owner or admin must do that',
    }
  }
  // Rule 1: an open transfer freezes the owner's role, so the transfer cannot be
  // raced by the person who started it.
  if (input.currentRole === 'owner' && input.transferPending) {
    return {
      ok: false,
      reason: 'an ownership transfer is open; finish or cancel it before changing your own role',
    }
  }
  // Rule 2: the last admin cannot step down, or nobody could restore access.
  if (input.currentRole === 'admin' && input.adminCount <= 1) {
    return {
      ok: false,
      reason: 'you are the last admin; make someone else an admin before you step down',
    }
  }
  if (input.currentRole === 'owner' && input.ownerCount <= 1) {
    return {
      ok: false,
      reason: 'you are the only owner; transfer ownership before you step down',
    }
  }
  return {
    ok: true,
    audit: { action: 'member.self_demoted', from: input.currentRole, to: input.newRole },
  }
}

/**
 * Rule 5: the confirmation states what the person loses, and that they cannot
 * undo it themselves. Returns the message keys the dialog renders.
 */
export function selfDemotionNotice(newRole: string): {
  irreversibilityKey: string
  lostKeys: string[]
} {
  const lost = ['members.manage']
  if (newRole !== 'admin' && newRole !== 'owner') lost.push('roles.manage')
  if (newRole === 'viewer' || newRole === 'commenter') lost.push('content.edit')
  if (newRole === 'viewer') lost.push('content.comment')
  return { irreversibilityKey: 'principals.selfDemote.irreversible', lostKeys: lost }
}
