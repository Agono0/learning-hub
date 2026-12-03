/**
 * Member removal and what happens to their work (ADX-003, spec 15.4).
 *
 * Removing a member never deletes their work by default. The dialog has
 * THREE branches and no preselected option (rule 1), so the admin makes an
 * explicit choice about the member's PRIVATE pages (shared pages stay in
 * place under their current owners, rule 5):
 *
 * - transfer: the pages move to a named recipient WITH their history and the
 *   member's review history and study stats (rules 2 and 7), and the audit
 *   log records the transfer;
 * - archive: the pages move into a workspace archive area, readable to
 *   admins only, marked archived, author's name retained (rule 3);
 * - delete: offered only AFTER the member is removed, requires typing the
 *   member's handle, and states what will be lost (rule 4).
 *
 * A removal cannot be undone from the UI; support can restore within a
 * stated period, and the dialog says so (rule 9). Comments and mentions by
 * the removed member stay, rendered under a removed-member label rather
 * than a broken link (rule 6).
 */

import type { MemberRow } from './members'

export const REMOVAL_BRANCHES = ['transfer', 'archive', 'delete'] as const
export type RemovalBranch = (typeof REMOVAL_BRANCHES)[number]

/** Support can restore a removed member within this window (rule 9). */
export const REMOVAL_RESTORE_DAYS = 30

export type RemovalDecision =
  | { ok: true; audit: { action: 'member.removed'; branch: RemovalBranch } }
  | { ok: false; reason: string }

/**
 * Decide a member removal. The branch must be named explicitly — the caller
 * passes exactly what the admin tapped, and this module refuses a missing
 * branch rather than defaulting one (rule 1).
 */
export function decideMemberRemoval(input: {
  actor: MemberRow
  target: MemberRow
  branch: RemovalBranch | null
  transferRecipientId?: string
  ownerCount: number
  recipientIsMember?: boolean
}): RemovalDecision {
  if (input.actor.id === input.target.id) {
    return { ok: false, reason: 'you cannot remove yourself; another owner or admin must do that' }
  }
  if (!input.branch) {
    return {
      ok: false,
      reason: 'choose what happens to the member’s private pages: transfer, archive or delete',
    }
  }
  if (!REMOVAL_BRANCHES.includes(input.branch)) {
    return { ok: false, reason: `unknown removal branch "${input.branch}"` }
  }
  if (input.target.role === 'owner' && input.ownerCount <= 1) {
    return { ok: false, reason: 'this is the last owner; transfer ownership first, then remove' }
  }
  // PRM-104 rule 6: the owner is never removed, not even when a second owner
  // exists — ownership has to move first (PRM-001), so the workspace always has
  // a person who can restore access.
  if (input.target.role === 'owner') {
    return { ok: false, reason: 'the owner cannot be removed; transfer ownership first' }
  }
  if (input.branch === 'transfer') {
    if (!input.transferRecipientId) {
      return {
        ok: false,
        reason: 'transfer needs the recipient who takes over the member’s private pages',
      }
    }
    if (input.transferRecipientId === input.target.id) {
      return { ok: false, reason: 'a member’s pages cannot be transferred to themselves' }
    }
    if (input.recipientIsMember === false) {
      return { ok: false, reason: 'the transfer recipient is not a member of this workspace' }
    }
  }
  return { ok: true, audit: { action: 'member.removed', branch: input.branch } }
}

export type DeleteContentDecision =
  { ok: true; audit: { action: 'member.content.deleted' } } | { ok: false; reason: string }

/**
 * Decide the delete branch's second step (rule 4): the member must already
 * be removed, and the confirmation is the member's handle TYPED, compared
 * exactly, so a misclick cannot erase work.
 */
export function decideContentDelete(input: {
  targetRemoved: boolean
  typedHandle: string
  memberHandle: string
}): DeleteContentDecision {
  if (!input.targetRemoved) {
    return { ok: false, reason: 'content deletion is offered only after the member is removed' }
  }
  if (input.typedHandle !== input.memberHandle) {
    return {
      ok: false,
      reason: 'type the member’s handle exactly to confirm deleting their private pages',
    }
  }
  return { ok: true, audit: { action: 'member.content.deleted' } }
}

/**
 * The label a removed member's comments and mentions render under (rule 6):
 * the name is retained for archives, but live surfaces show a removed-member
 * label so no link points at a missing profile.
 */
export function removedMemberLabel(displayName: string): string {
  return `${displayName} (removed member)`
}
