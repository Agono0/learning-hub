/**
 * Accepting an invitation (INV-002, spec 15.14).
 *
 * Opening a valid invite leads to a screen that states the workspace, the
 * role and the inviter BEFORE the person commits (rule 1), then joins them:
 * an existing account with the invited address joins on one confirmation
 * and no new account is created (rule 2); a new account is created with the
 * invited address as its verified address (rule 3), and accepting itself
 * verifies the address (rule 4) — the invite went there, so completing it
 * proves control.
 *
 * The seat counts from ACCEPTANCE, not from the invite (rule 5, ENT-004
 * rule 4): the member row the repo writes at acceptance is what the seat
 * counter sees.
 *
 * Refusal paths this module decides:
 *
 * - a second use of the same token by anyone other than the account that
 *   accepted it grants nothing and says who joined (INV-001 rule 2, #7844);
 * - a workspace deleted between invite and acceptance creates nothing and
 *   says so plainly (rule 7);
 * - a person already in the workspace under a different address gets no
 *   second membership (rule 8).
 *
 * The invite's address is not compared to the caller, and rule 3's refusal on a different address
 * is gone with that comparison (#7820). A session carries an account id and no address, so the only
 * address a comparison could use is one the client sent, which is not evidence of anything. What an
 * acceptance proves is control of the link, which is what the invite row records.
 *
 * The expiry pauses while the sign-up form is open (rule 3): the accept
 * handler calls {@link planSignupExpiryPause} when the form opens, up to a
 * stated window, so a slow reader is not raced by the clock.
 */

import { maskAddress } from './invite'

/** The expiry pause while a sign-up form is open (rule 3). */
export const SIGNUP_EXPIRY_PAUSE_HOURS = 1

export interface InviteForAccept {
  id: string
  workspaceId: string
  email: string
  role: string
  expiresAt: string
  acceptedAt: string | null
  acceptedBy: string | null
  /** The account the seat was given to, when the row records one (#3934). */
  acceptedByActorId?: string | null
  revokedAt: string | null
  inviterName: string
  workspaceName: string
  workspaceDeleted: boolean
}

/** What the accept screen states before the person commits (rule 1). */
export interface AcceptPreview {
  workspaceName: string
  role: string
  inviterName: string
  expiresAt: string
}

export type AcceptDecision =
  | {
      ok: true
      outcome: 'joined-existing-account' | 'joined-new-account' | 'already-accepted'
      member: { workspaceId: string; email: string; role: string }
      audit: { action: 'member.joined' } | null
    }
  | { ok: false; reason: string; alreadyJoinedBy?: string }

/**
 * Decide an acceptance. `callerActorId` is the account the request is signed in as: the server knows
 * no address for a session, so the account is the whole of what it knows about the caller.
 */
export function decideInviteAccept(input: {
  invite: InviteForAccept
  /** The account the request is signed in as, or null when there is none to name. */
  callerActorId?: string | null
  now: string
  alreadyMemberUnderAnotherAddress: boolean
}): AcceptDecision {
  const invite = input.invite
  if (invite.workspaceDeleted) {
    return { ok: false, reason: 'this workspace no longer exists; the invite cannot be used' }
  }
  if (invite.revokedAt) {
    return { ok: false, reason: 'this invite was revoked by the workspace' }
  }
  if (invite.acceptedAt) {
    // PRM-021 rule 5: a second accept by the SAME account is idempotent and returns the same grant;
    // a second accept by anyone else says who joined. The account is what the repeat is judged on,
    // because the account is what a member session is issued for (#7844). An address is not a
    // substitute: it comes from the request body, so a caller who sent the invited address reached
    // this branch and left with a session bound to the row the first acceptor created.
    if (input.callerActorId && invite.acceptedByActorId === input.callerActorId) {
      return {
        ok: true,
        outcome: 'already-accepted',
        member: { workspaceId: invite.workspaceId, email: invite.email, role: invite.role },
        audit: null,
      }
    }
    return {
      ok: false,
      reason: `this invite was already used${invite.acceptedBy ? `; ${maskAddress(invite.acceptedBy)} joined with it` : ''}`,
      // Only an address is shown back. Rows written before #3934 can hold any string the client sent
      // ('self', a name, an id), and echoing that tells the caller nothing true.
      alreadyJoinedBy: invite.acceptedBy?.includes('@') ? invite.acceptedBy : undefined,
    }
  }
  if (Date.parse(input.now) > Date.parse(invite.expiresAt)) {
    return { ok: false, reason: 'this invite has expired; ask the workspace for a new one' }
  }
  if (input.alreadyMemberUnderAnotherAddress) {
    return { ok: false, reason: 'you are already a member of this workspace under another address' }
  }
  const outcome = input.callerActorId ? 'joined-existing-account' : 'joined-new-account'
  return {
    ok: true,
    outcome,
    member: { workspaceId: invite.workspaceId, email: invite.email, role: invite.role },
    audit: { action: 'member.joined' },
  }
}

/** The preview the accept screen shows (rule 1); nothing about content. */
export function inviteAcceptPreview(invite: InviteForAccept): AcceptPreview {
  return {
    workspaceName: invite.workspaceName,
    role: invite.role,
    inviterName: invite.inviterName,
    expiresAt: invite.expiresAt,
  }
}

/**
 * The sign-up expiry pause (rule 3): from the moment the form opens, the
 * invite cannot expire for up to {@link SIGNUP_EXPIRY_PAUSE_HOURS}, so a
 * person completing sign-up is not raced by the clock. Returns the paused
 * expiry to store on the invite row.
 */
export function planSignupExpiryPause(invite: InviteForAccept, now: string): string {
  const paused = Date.parse(now) + SIGNUP_EXPIRY_PAUSE_HOURS * 60 * 60 * 1000
  const original = Date.parse(invite.expiresAt)
  return new Date(Math.max(paused, original)).toISOString()
}
