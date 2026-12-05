/**
 * Group invites (spec SOC-1601 to SOC-1604). Pure rules: bounds, the active limit, tombstones,
 * the code alphabet and code checking. Hashing and randomness are passed in so the module has no
 * I/O and tests stay deterministic. A stored invite holds only a digest, never the code.
 */

export const INVITE_MIN_LIFETIME_MS = 60_000
export const INVITE_MAX_LIFETIME_MS = 7 * 86_400_000
export const INVITE_DEFAULT_USES = 1
export const INVITE_MAX_USES = 20
export const MAX_ACTIVE_INVITES = 5
export const MAX_STORED_INVITES = 1000
export const TOMBSTONE_MS = 7 * 86_400_000
/** Proposal in SOC-1604: 8 characters. */
export const INVITE_CODE_LENGTH = 8
/** Excludes 0, 1, I, L and O, like the room code alphabet. */
export const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export type InviteRole = 'member' | 'officer'

export interface GroupInvite {
  id: string
  groupId: string
  codeDigest: string
  role: InviteRole
  maxUses: number
  usedCount: number
  expiresAt: number
  createdBy: string
  createdAt: number
  revokedAt: number | null
  revokedBy?: string | null
  lastUsedAt?: number | null
}

export type InviteRequestError =
  | { code: 'lifetime_too_short'; minMs: number }
  | { code: 'lifetime_too_long'; maxMs: number }
  | { code: 'bad_uses'; min: 1; max: number }
  | { code: 'too_many_active'; max: number; activeIds: string[] }

export type InviteState = 'active' | 'expired' | 'used_up' | 'revoked'

export function inviteState(invite: GroupInvite, now: number): InviteState {
  if (invite.revokedAt !== null) return 'revoked'
  if (now >= invite.expiresAt) return 'expired'
  if (invite.usedCount >= invite.maxUses) return 'used_up'
  return 'active'
}

export function activeInvites(invites: GroupInvite[], now: number): GroupInvite[] {
  return invites.filter((i) => inviteState(i, now) === 'active')
}

/** Checks the lifetime, the use limit and the active bound before an invite is created. */
export function validateInviteRequest(
  request: { lifetimeMs: number; maxUses?: number },
  existing: GroupInvite[],
  now: number,
): InviteRequestError | null {
  if (request.lifetimeMs < INVITE_MIN_LIFETIME_MS) {
    return { code: 'lifetime_too_short', minMs: INVITE_MIN_LIFETIME_MS }
  }
  if (request.lifetimeMs > INVITE_MAX_LIFETIME_MS) {
    return { code: 'lifetime_too_long', maxMs: INVITE_MAX_LIFETIME_MS }
  }
  const uses = request.maxUses ?? INVITE_DEFAULT_USES
  if (!Number.isInteger(uses) || uses < 1 || uses > INVITE_MAX_USES) {
    return { code: 'bad_uses', min: 1, max: INVITE_MAX_USES }
  }
  const active = activeInvites(existing, now)
  if (active.length >= MAX_ACTIVE_INVITES) {
    return {
      code: 'too_many_active',
      max: MAX_ACTIVE_INVITES,
      activeIds: active.map((i) => i.id),
    }
  }
  return null
}

/** The one line the creator sees: remaining uses and the expiry time. */
export function inviteSummaryLine(invite: GroupInvite): string {
  const left = Math.max(0, invite.maxUses - invite.usedCount)
  return `${left} of ${invite.maxUses} uses left, expires ${new Date(invite.expiresAt).toISOString()}`
}

/** Builds a code from caller supplied random integers, one per character. */
export function codeFromRandom(randoms: number[]): string {
  if (randoms.length !== INVITE_CODE_LENGTH) {
    throw new Error(`need ${INVITE_CODE_LENGTH} random values`)
  }
  return randoms
    .map((r) => INVITE_ALPHABET[Math.abs(Math.trunc(r)) % INVITE_ALPHABET.length])
    .join('')
}

/** Case insensitive, trimmed, and every character must come from the alphabet. */
export function normalizeInviteCode(input: string): string | null {
  const code = input.trim().toUpperCase()
  if (code.length !== INVITE_CODE_LENGTH) return null
  for (const ch of code) if (!INVITE_ALPHABET.includes(ch)) return null
  return code
}

export type JoinLookup = { found: true; invite: GroupInvite } | { found: false }

/**
 * Looks a typed code up by digest. Every failure, whether a wrong code, an expired invite, a used
 * up invite or a revoked one, is the same `{ found: false }`, so a stranger learns nothing.
 */
export function lookupInvite(
  typed: string,
  invites: GroupInvite[],
  digest: (code: string) => string,
  now: number,
): JoinLookup {
  const code = normalizeInviteCode(typed)
  if (!code) return { found: false }
  const d = digest(code)
  const invite = invites.find((i) => i.codeDigest === d)
  if (!invite || inviteState(invite, now) !== 'active') return { found: false }
  return { found: true, invite }
}

/** Revoking keeps the row; a second revoke changes nothing, and a revoked invite never revives. */
export function revokeInvite(invite: GroupInvite, by: string, now: number): GroupInvite {
  if (invite.revokedAt !== null) return invite
  return { ...invite, revokedAt: now, revokedBy: by }
}

/** Revoking a group's invites together, for a group delete. */
export function revokeAllInvites(invites: GroupInvite[], by: string, now: number): GroupInvite[] {
  return invites.map((i) => revokeInvite(i, by, now))
}

/** True while an inactive invite is still listed as a tombstone. */
export function isTombstoneVisible(invite: GroupInvite, now: number): boolean {
  const ended =
    invite.revokedAt !== null ? invite.revokedAt : now >= invite.expiresAt ? invite.expiresAt : null
  return ended !== null && now - ended < TOMBSTONE_MS
}

/** Rows to keep: active ones, visible tombstones, and at most 1000 with the oldest tombstone dropped first. */
export function pruneInvites(invites: GroupInvite[], now: number): GroupInvite[] {
  const kept = invites.filter((i) => inviteState(i, now) === 'active' || isTombstoneVisible(i, now))
  if (kept.length <= MAX_STORED_INVITES) return kept
  const active = kept.filter((i) => inviteState(i, now) === 'active')
  const tombs = kept
    .filter((i) => inviteState(i, now) !== 'active')
    .sort((a, b) => b.createdAt - a.createdAt)
  return [...active, ...tombs.slice(0, Math.max(0, MAX_STORED_INVITES - active.length))]
}

/** What the owner's list shows per invite: no code, and last use to the minute with no user. */
export interface InviteListRow {
  id: string
  createdAt: number
  expiresAt: number
  usedCount: number
  maxUses: number
  role: InviteRole
  state: InviteState
  lastUsedMinute: number | null
}

export function inviteListRows(invites: GroupInvite[], now: number): InviteListRow[] {
  return invites
    .filter((i) => inviteState(i, now) === 'active' || isTombstoneVisible(i, now))
    .map((i) => ({
      id: i.id,
      createdAt: i.createdAt,
      expiresAt: i.expiresAt,
      usedCount: i.usedCount,
      maxUses: i.maxUses,
      role: i.role,
      state: inviteState(i, now),
      lastUsedMinute: i.lastUsedAt == null ? null : Math.floor(i.lastUsedAt / 60_000) * 60_000,
    }))
}
