/**
 * Workspace invitations: creating, resending and revoking (INV-001 and
 * INV-003, spec 15.14). Accepting lives in `accept.ts`; domain join in
 * `domain-join.ts`.
 *
 * An invite is a five-fact row (workspace, address, role, inviter, expiry)
 * shown before it is sent (rule 1). Its token:
 *
 * - is single use: accepting consumes it, and a second use reports who
 *   joined without granting anything (rule 2);
 * - is bound to the invited address: opening it as a different address is
 *   refused with the invited address MASKED (rule 3, see
 *   {@link maskAddress});
 * - expires: the default is stated, the admin may choose shorter up to a
 *   stated maximum, and an expired invite is never silently renewed
 *   (rule 4); a resend after expiry issues a FRESH expiry (INV-003 rule 6);
 * - appears in no log line, referrer or analytics event (rule 8): only its
 *   HASH is stored, and the email link is the only copy. Tokens mint with
 *   the `lhi.` prefix so a leak grep has one pattern to find.
 *
 * An owner role can never be granted by invite (rule 6): ownership moves
 * through the explicit transfer (ADX-004). An invite for an address that is
 * already an active member is refused with the specific reason (rule 5).
 *
 * Resend invalidates the old token (INV-003 rule 1) and is rate limited per
 * invite and per workspace (rule 2). Revoking frees the seat IMMEDIATELY
 * (rule 4, ADX-001 rule 7) and never removes someone who already accepted —
 * that is the member removal flow (rule 5).
 */

import { BUILTIN_ROLES, type BuiltinRole } from './capabilities'

/** Invite expiry bounds (INV-001 rule 4). */
export const INVITE_DEFAULT_EXPIRY_DAYS = 7
export const INVITE_MAX_EXPIRY_DAYS = 30

/** Resend limits (INV-003 rule 2). */
export const INVITE_MAX_RESENDS_PER_INVITE = 5
export const INVITE_MAX_RESENDS_PER_WORKSPACE_PER_DAY = 20

/** Token prefix for invite links; stored hashed, never logged (rule 8). */
export const INVITE_TOKEN_PREFIX = 'lhi.'

export type InviteCreateDecision =
  | { ok: true; expiresAt: string; audit: { action: 'invite.created' } }
  | { ok: false; reason: string }

export function isValidEmail(address: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)
}

/**
 * Mask an address for the wrong-account refusal (rule 3): enough to
 * recognise, not enough to read — `j***@e***.com`.
 */
export function maskAddress(address: string): string {
  const at = address.indexOf('@')
  if (at <= 0) return '***'
  const local = address.slice(0, at)
  const domain = address.slice(at + 1)
  const dot = domain.lastIndexOf('.')
  const domainName = dot > 0 ? domain.slice(0, dot) : domain
  const tld = dot > 0 ? domain.slice(dot) : ''
  return `${local.slice(0, 1)}***@${domainName.slice(0, 1)}***${tld}`
}

/**
 * Decide an invite creation. The repo feeds `existingMember` and
 * `pendingInvite` from its tables; the decision stays pure.
 */
export function decideInviteCreate(input: {
  email: string
  role: string
  expiryDays?: number
  now: string
  existingMember: { state: string; deactivated?: boolean } | null
  pendingInvite: boolean
}): InviteCreateDecision {
  if (!isValidEmail(input.email)) {
    return { ok: false, reason: `"${input.email}" is not an email address an invite can go to` }
  }
  if (input.role === 'owner') {
    return {
      ok: false,
      reason: 'an owner cannot be invited; transfer ownership from the ownership panel instead',
    }
  }
  if (!BUILTIN_ROLES.includes(input.role as BuiltinRole)) {
    return { ok: false, reason: `unknown role "${input.role}"` }
  }
  if (input.existingMember && input.existingMember.deactivated) {
    return {
      ok: false,
      reason: `${maskAddress(input.email)} is a deactivated member; reactivate them instead of inviting`,
    }
  }
  if (input.existingMember && input.existingMember.state === 'active') {
    return {
      ok: false,
      reason: `${maskAddress(input.email)} is already a member of this workspace`,
    }
  }
  if (input.pendingInvite) {
    return {
      ok: false,
      reason: `an invite for ${maskAddress(input.email)} is already pending; resend or revoke it`,
    }
  }
  const days = input.expiryDays ?? INVITE_DEFAULT_EXPIRY_DAYS
  if (!Number.isInteger(days) || days < 1) {
    return { ok: false, reason: 'an invite needs an expiry of at least one day' }
  }
  if (days > INVITE_MAX_EXPIRY_DAYS) {
    return { ok: false, reason: `an invite can live at most ${INVITE_MAX_EXPIRY_DAYS} days` }
  }
  const expiresAt = new Date(Date.parse(input.now) + days * 24 * 60 * 60 * 1000).toISOString()
  return { ok: true, expiresAt, audit: { action: 'invite.created' } }
}

export type ResendDecision =
  | { ok: true; newExpiresAt: string; audit: { action: 'invite.resent' } }
  | { ok: false; reason: string }

/**
 * Decide a resend (INV-003): a new token replaces the old (the repo rotates
 * the hash), the limit is per invite and per workspace, and a resend after
 * expiry issues a FRESH expiry rather than reviving the old date (rule 6).
 */
export function decideInviteResend(input: {
  resendCount: number
  resendsTodayInWorkspace: number
  now: string
  revokedAt: string | null
  acceptedAt: string | null
}): ResendDecision {
  if (input.revokedAt) {
    return { ok: false, reason: 'this invite was revoked; create a new one instead' }
  }
  if (input.acceptedAt) {
    return { ok: false, reason: 'this invite was already accepted; the person is a member' }
  }
  if (input.resendCount >= INVITE_MAX_RESENDS_PER_INVITE) {
    return {
      ok: false,
      reason: `this invite was resent the maximum of ${INVITE_MAX_RESENDS_PER_INVITE} times`,
    }
  }
  if (input.resendsTodayInWorkspace >= INVITE_MAX_RESENDS_PER_WORKSPACE_PER_DAY) {
    return {
      ok: false,
      reason: `this workspace resent ${INVITE_MAX_RESENDS_PER_WORKSPACE_PER_DAY} invites today; try again tomorrow`,
    }
  }
  const newExpiresAt = new Date(
    Date.parse(input.now) + INVITE_DEFAULT_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString()
  return { ok: true, newExpiresAt, audit: { action: 'invite.resent' } }
}

export type RevokeDecision =
  | { ok: true; freesSeatImmediately: true; audit: { action: 'invite.revoked' } }
  | { ok: false; reason: string }

/**
 * Decide a revoke (INV-003 rules 3 and 4): the link fails with the stated
 * reason from the moment the row is marked, and the seat frees immediately.
 */
export function decideInviteRevoke(input: {
  revokedAt: string | null
  acceptedAt: string | null
}): RevokeDecision {
  if (input.revokedAt) {
    return { ok: false, reason: 'this invite is already revoked' }
  }
  if (input.acceptedAt) {
    return {
      ok: false,
      reason: 'this invite was already accepted; removing the member is the member removal flow',
    }
  }
  return { ok: true, freesSeatImmediately: true, audit: { action: 'invite.revoked' } }
}
