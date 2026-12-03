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

/**
 * Resend limits (PRM-022 rule 3, PRM-024 rule 2): the SAME token is sent again,
 * at most once per hour and twice per invite. Expiry still runs from the first
 * send (PRM-024 rule 1), so a resend never buys time.
 */
export const INVITE_MAX_RESENDS_PER_INVITE = 2
export const INVITE_MAX_RESENDS_PER_WORKSPACE_PER_DAY = 20
export const INVITE_RESEND_MIN_INTERVAL_MINUTES = 60

/** One extension per invite, seven days (PRM-024 rule 3). */
export const INVITE_EXTEND_DAYS = 7

/** Creation rate limits (PRM-025 rule 1, `proposal`). */
export const INVITE_RATE_PER_PRINCIPAL_PER_HOUR = 20
export const INVITE_RATE_PER_WORKSPACE_PER_DAY = 200
/** An owner may raise the workspace daily limit to ten times the default (PRM-025 rule 5). */
export const INVITE_RATE_WORKSPACE_MAX_MULTIPLIER = 10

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
  { ok: true; audit: { action: 'invite.resent' } } | { ok: false; reason: string }

/**
 * Decide a resend (PRM-022 rule 3, PRM-024 rules 1 and 2). The SAME token goes
 * out again, so the stored hash does not change; the send is at most once per
 * hour per invite and twice per invite overall; and the expiry keeps running
 * from the first send, so a resend never extends it.
 */
export function decideInviteResend(input: {
  resendCount: number
  resendsTodayInWorkspace: number
  now: string
  lastSentAt: string | null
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
  if (
    input.lastSentAt &&
    Date.parse(input.now) - Date.parse(input.lastSentAt) <
      INVITE_RESEND_MIN_INTERVAL_MINUTES * 60 * 1000
  ) {
    return {
      ok: false,
      reason: `this invite was sent less than ${INVITE_RESEND_MIN_INTERVAL_MINUTES} minutes ago; wait before resending`,
    }
  }
  if (input.resendsTodayInWorkspace >= INVITE_MAX_RESENDS_PER_WORKSPACE_PER_DAY) {
    return {
      ok: false,
      reason: `this workspace resent ${INVITE_MAX_RESENDS_PER_WORKSPACE_PER_DAY} invites today; try again tomorrow`,
    }
  }
  return { ok: true, audit: { action: 'invite.resent' } }
}

export type ExtendDecision =
  | { ok: true; newExpiresAt: string; audit: { action: 'invite.extended' } }
  | { ok: false; reason: string }

/**
 * Decide an expiry extension (PRM-024 rules 3 and 4): seven more days, once,
 * and only while the invite still lives. An expired invite is revoked and
 * reissued instead.
 */
export function decideInviteExtend(input: {
  expiresAt: string
  extendedAt: string | null
  revokedAt: string | null
  acceptedAt: string | null
  now: string
}): ExtendDecision {
  if (input.revokedAt) {
    return { ok: false, reason: 'this invite was revoked; create a new one instead' }
  }
  if (input.acceptedAt) {
    return { ok: false, reason: 'this invite was already accepted; the person is a member' }
  }
  if (Date.parse(input.now) > Date.parse(input.expiresAt)) {
    return { ok: false, reason: 'an expired invite cannot be extended; revoke it and invite again' }
  }
  if (input.extendedAt) {
    return { ok: false, reason: 'this invite was already extended once' }
  }
  const newExpiresAt = new Date(
    Date.parse(input.expiresAt) + INVITE_EXTEND_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString()
  return { ok: true, newExpiresAt, audit: { action: 'invite.extended' } }
}

export type RateLimitDecision =
  { ok: true } | { ok: false; retryAfterSeconds: number; audit: { action: 'denied' } }

/**
 * Decide whether an invite creation may proceed (PRM-025). The counts come
 * from the database counters, attempts included (rule 2), and a refusal says
 * nothing about which address or counter tripped (rule 3).
 */
export function decideInviteRateLimit(input: {
  principalCountThisHour: number
  workspaceCountToday: number
  workspaceDailyLimit: number
  secondsUntilHourReset: number
  secondsUntilDayReset: number
}): RateLimitDecision {
  if (input.principalCountThisHour > INVITE_RATE_PER_PRINCIPAL_PER_HOUR) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil(input.secondsUntilHourReset)),
      audit: { action: 'denied' },
    }
  }
  if (input.workspaceCountToday > input.workspaceDailyLimit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil(input.secondsUntilDayReset)),
      audit: { action: 'denied' },
    }
  }
  return { ok: true }
}

/** The effective workspace daily limit an owner setting can raise (PRM-025 rule 5). */
export function workspaceInviteDailyLimit(setting: number | null | undefined): number {
  if (setting == null) return INVITE_RATE_PER_WORKSPACE_PER_DAY
  const cap = INVITE_RATE_PER_WORKSPACE_PER_DAY * INVITE_RATE_WORKSPACE_MAX_MULTIPLIER
  return Math.max(1, Math.min(Math.floor(setting), cap))
}

/** One pending row as the list shows it (PRM-022 rules 1, 4 and 6). */
export interface InviteListRow {
  id: string
  email: string
  role: string
  expiresAt: string
  lastSentAt: string | null
  resendCount: number
  extendedAt: string | null
  /** True once the invited address holds an active member row by any path. */
  joined: boolean
}

export interface InviteListView {
  /** Live invites, soonest expiry first (rule 1). */
  pending: InviteListRow[]
  /** Expired rows, kept apart and collapsed by the UI (rule 1). */
  expired: InviteListRow[]
}

/**
 * Split and order the invite list (PRM-022 rule 1): live rows by expiry,
 * soonest first; expired rows in their own group. The token never appears
 * here (rule 4) because the repo never selects the hash for this view.
 */
export function decideInviteList(rows: InviteListRow[], now: string): InviteListView {
  const byExpiry = (a: InviteListRow, b: InviteListRow) =>
    Date.parse(a.expiresAt) - Date.parse(b.expiresAt)
  const pending = rows.filter((r) => Date.parse(r.expiresAt) > Date.parse(now)).sort(byExpiry)
  const expired = rows.filter((r) => Date.parse(r.expiresAt) <= Date.parse(now)).sort(byExpiry)
  return { pending, expired }
}

/** The four states an invite link can resolve to (PRM-021). */
export type InviteViewState = 'acceptable' | 'expired' | 'revoked' | 'accepted'

/**
 * Resolve which screen an invite link shows (PRM-021): revoked and accepted
 * outrank expiry, because they say what happened; none of the states leaks
 * page content.
 */
export function resolveInviteViewState(
  invite: { revokedAt: string | null; acceptedAt: string | null; expiresAt: string },
  now: string,
): InviteViewState {
  if (invite.revokedAt) return 'revoked'
  if (invite.acceptedAt) return 'accepted'
  if (Date.parse(now) > Date.parse(invite.expiresAt)) return 'expired'
  return 'acceptable'
}

/** The page audiences with catalog wording (PRM-020 rule 1). */
export const AUDIENCE_KINDS = ['only_you', 'invited', 'link', 'workspace', 'internet'] as const
export type AudienceKind = (typeof AUDIENCE_KINDS)[number]

/**
 * Join the audiences a page carries into one sentence of kinds (PRM-020 rule
 * 2): two audiences sit side by side, never a merged phrase. The visible
 * words come from the i18n catalog, keyed by kind; this only fixes the order
 * and the join.
 */
export function audienceKindList(kinds: readonly AudienceKind[]): AudienceKind[] {
  const seen = new Set<AudienceKind>()
  for (const k of kinds) {
    if (!AUDIENCE_KINDS.includes(k)) throw new Error(`unknown audience kind "${k}"`)
    seen.add(k)
  }
  return AUDIENCE_KINDS.filter((k) => seen.has(k))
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
