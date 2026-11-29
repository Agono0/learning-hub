/**
 * Ownership transfer and succession (ADX-004, spec 15.4).
 *
 * A workspace always has at least one owner. The transfer is ONE atomic
 * action: it promotes the new owner and demotes the old one in a single
 * transaction, and the post-transfer state is verified in that same
 * transaction (rule 10), so a failure leaves the OLD owner in place rather
 * than no owner. The repo runs the transaction; this module decides whether
 * a transfer may run and what it writes.
 *
 * The other half is the two refusal paths:
 *
 * - an owner cannot LEAVE while they own: the leave is refused with the
 *   reason and a pointer at the transfer flow (rule 4);
 * - when the last owner's account is deleted outside a transfer, the
 *   workspace is HELD for support to assign an owner, and no one else gains
 *   access meanwhile (rule 5) — {@link planOwnerlessHold} computes that
 *   state.
 */

import type { MemberRow } from './members'

export type TransferDecision =
  | {
      ok: true
      audit: {
        action: 'workspace.owner.changed'
        oldOwner: { id: string; role: 'owner' }
        newOwner: { id: string; role: 'owner' }
        oldOwnerNewRole: string
      }
    }
  | { ok: false; reason: string }

/**
 * Decide an ownership transfer.
 *
 * - the target must be an ACTIVE member (rule 2): ownership cannot land on
 *   an invited or suspended account;
 * - a single-member workspace cannot transfer (rule 9): there is nobody to
 *   hand to, and the dialog says why;
 * - the old owner picks the role they keep (rule 3): admin or anything
 *   narrower, never owner — a transfer leaves exactly one NEW owner;
 * - the seat count does not change (rule 7): both members existed before and
 *   after, so ENT-004 never sees a blip.
 */
export function decideOwnershipTransfer(input: {
  actor: MemberRow
  target: MemberRow
  oldOwnerNewRole: string
  activeMemberCount: number
}): TransferDecision {
  if (input.actor.role !== 'owner') {
    return { ok: false, reason: 'only an owner can transfer ownership' }
  }
  if (input.actor.id === input.target.id) {
    return { ok: false, reason: 'ownership cannot be transferred to yourself' }
  }
  if (input.activeMemberCount < 2) {
    return {
      ok: false,
      reason: 'a workspace with a single member cannot transfer ownership; invite someone first',
    }
  }
  if (input.target.state !== 'active') {
    return {
      ok: false,
      reason: `ownership can only move to an active member; this member is ${input.target.state}`,
    }
  }
  if (input.oldOwnerNewRole === 'owner') {
    return {
      ok: false,
      reason: 'after a transfer the old owner keeps a non-owner role; choose one',
    }
  }
  return {
    ok: true,
    audit: {
      action: 'workspace.owner.changed',
      oldOwner: { id: input.actor.id, role: 'owner' },
      newOwner: { id: input.target.id, role: 'owner' },
      oldOwnerNewRole: input.oldOwnerNewRole,
    },
  }
}

/**
 * The owner-leave refusal (rule 4): an owner leaves only after transferring.
 * Returns the reason with the transfer pointer, or null when the member is
 * not an owner and may leave freely.
 */
export function refuseOwnerLeave(member: MemberRow, ownerCount: number): string | null {
  if (member.role !== 'owner') return null
  if (ownerCount > 1) return null
  return 'you are the last owner; transfer ownership from the ownership panel before leaving the workspace'
}

/**
 * The ownerless hold (rule 5): the last owner's account was deleted outside
 * a transfer. The workspace becomes read-only for everyone and waits for
 * support to assign an owner; NO existing member gains access or powers in
 * the meantime.
 */
export interface OwnerlessHold {
  state: 'held-for-support'
  readOnly: true
  reason: string
}

export function planOwnerlessHold(workspaceId: string): OwnerlessHold {
  return {
    state: 'held-for-support',
    readOnly: true,
    reason: `workspace ${workspaceId} lost its last owner; it is read-only until support assigns an owner`,
  }
}
