/**
 * Personal API tokens (spec 11.10, PRM-125 and PRM-126).
 *
 * A token carries an explicit capability list, a mandatory expiry and a label (PRM-125). The list can
 * never be wider than what its creator holds (rule 1), the expiry is required and capped by the
 * workspace session policy when that is shorter (rule 2), and four capabilities are held back in
 * release 1 (rule 5). The secret is returned once, and what is stored is a salted hash (rule 4).
 *
 * Rotation (PRM-126) keeps the old token working for a 24 hour overlap and then ends it on its own,
 * `last_used_at` is written at most once a minute, and a token unused for 30 days is flagged rather
 * than revoked.
 */

export const TOKEN_MAX_DAYS = 365
export const TOKEN_OVERLAP_HOURS = 24
export const TOKEN_UNUSED_DAYS = 30
export const TOKEN_LABEL_MAX = 60
export const TOKEN_SECRET_BYTES = 32
const MINUTE_MS = 60_000
const DAY_MS = 86_400_000

/**
 * Rule 5: capabilities no token may hold in release 1, by the ids the workspace catalog uses and by
 * the older names the spec uses, so a caller cannot slip one through with a different spelling.
 */
export const TOKEN_RESERVED_CAPABILITIES: readonly string[] = [
  'billing',
  'billing.view',
  'billing.manage',
  'member.manage',
  'members.role',
  'members.remove',
  'workspace.delete',
  'danger.delete-workspace',
  'danger.transfer-ownership',
  'audit.read',
  // A moderation decision is a person's, recorded against their session actor; a key that outlives
  // the person must never carry it (rule 11).
  'marketplace.moderate',
]

export type TokenError =
  | 'token_scope_too_broad'
  | 'token_scope_reserved'
  | 'token_expiry_required'
  | 'token_expiry_too_long'
  | 'token_label'

export interface TokenRequestInput {
  label: string
  capabilities: readonly string[]
  /** What the creator holds right now (PRM-125 rule 1). */
  creatorCapabilities: readonly string[]
  /** ISO-8601, required. */
  expiresAt: string | null
  nowMs: number
  /** The workspace session policy in days, when it is shorter than a year (rule 2). */
  maxSessionDays?: number | null
}

export type TokenRequestResult =
  | { ok: true; capabilities: string[]; expiresAt: string; days: number }
  | { ok: false; error: TokenError }

/** Rule 1 to rule 5, in one place, so a route cannot check three of them and forget the fourth. */
export function validateTokenRequest(input: TokenRequestInput): TokenRequestResult {
  const label = input.label.trim()
  if (label.length < 1 || label.length > TOKEN_LABEL_MAX) return { ok: false, error: 'token_label' }

  const capabilities = [...new Set(input.capabilities.map((c) => c.trim()).filter(Boolean))]
  if (capabilities.length === 0) return { ok: false, error: 'token_scope_too_broad' }
  if (capabilities.some((c) => TOKEN_RESERVED_CAPABILITIES.includes(c))) {
    return { ok: false, error: 'token_scope_reserved' }
  }
  const held = new Set(input.creatorCapabilities)
  if (capabilities.some((c) => !held.has(c))) return { ok: false, error: 'token_scope_too_broad' }

  if (!input.expiresAt) return { ok: false, error: 'token_expiry_required' }
  const expires = Date.parse(input.expiresAt)
  if (!Number.isFinite(expires) || expires <= input.nowMs) {
    return { ok: false, error: 'token_expiry_required' }
  }
  const days = Math.ceil((expires - input.nowMs) / DAY_MS)
  const cap = Math.min(
    TOKEN_MAX_DAYS,
    input.maxSessionDays && input.maxSessionDays > 0 ? input.maxSessionDays : TOKEN_MAX_DAYS,
  )
  if (days > cap) return { ok: false, error: 'token_expiry_too_long' }
  return { ok: true, capabilities, expiresAt: new Date(expires).toISOString(), days }
}

/** Rule 4: 32 bytes from the platform's CSPRNG, base64url, returned once and never stored. */
export function generateTokenSecret(): string {
  const bytes = new Uint8Array(TOKEN_SECRET_BYTES)
  crypto.getRandomValues(bytes)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Rule 4: a random salt per token, so two equal secrets never hash alike. */
export function generateSalt(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Rule 4: SHA-256 over the salt and the secret. The secret itself is never stored. */
export async function hashTokenSecret(secret: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${secret}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Whether a presented secret matches what was stored for this salt. */
export async function tokenSecretMatches(
  presented: string,
  salt: string,
  storedHash: string,
): Promise<boolean> {
  return (await hashTokenSecret(presented, salt)) === storedHash
}

export type TokenState = 'active' | 'overlapping' | 'revoked' | 'expired' | 'unused'

export interface TokenFacts {
  revokedAt?: string | null
  expiresAt: string
  overlapEndsAt?: string | null
  lastUsedAt?: string | null
}

/**
 * What the list says about one token, most final first (PRM-126 rule 4): a revoked token is revoked,
 * an expired one expired, one inside its rotation overlap says so, and one never used for 30 days is
 * flagged unused rather than revoked.
 */
export function tokenState(token: TokenFacts, nowMs: number): TokenState {
  if (token.revokedAt) return 'revoked'
  const expires = Date.parse(token.expiresAt)
  if (Number.isFinite(expires) && nowMs >= expires) return 'expired'
  const overlapEnds = token.overlapEndsAt ? Date.parse(token.overlapEndsAt) : null
  if (overlapEnds !== null && Number.isFinite(overlapEnds) && nowMs < overlapEnds)
    return 'overlapping'
  const lastUsed = token.lastUsedAt ? Date.parse(token.lastUsedAt) : null
  if (
    lastUsed === null ||
    (Number.isFinite(lastUsed) && nowMs - lastUsed >= TOKEN_UNUSED_DAYS * DAY_MS)
  ) {
    return 'unused'
  }
  return 'active'
}

/** Rule 1: the moment the old token stops working after a rotation. */
export function overlapEndsAt(nowMs: number): string {
  return new Date(nowMs + TOKEN_OVERLAP_HOURS * 3_600_000).toISOString()
}

/** Rule 3: `last_used_at` is written at most once a minute per token. */
export function shouldTouchLastUsed(lastUsedAt: string | null | undefined, nowMs: number): boolean {
  if (!lastUsedAt) return true
  const last = Date.parse(lastUsedAt)
  if (!Number.isFinite(last)) return true
  return nowMs - last >= MINUTE_MS
}

/** Days left before the token expires, floored at zero. */
export function tokenDaysLeft(expiresAt: string, nowMs: number): number {
  const expires = Date.parse(expiresAt)
  if (!Number.isFinite(expires)) return 0
  return Math.max(0, Math.ceil((expires - nowMs) / DAY_MS))
}

/** The capabilities a person may hand to a token: what they hold, minus the reserved ones. */
export function offerableCapabilities(creatorCapabilities: readonly string[]): string[] {
  return creatorCapabilities.filter((c) => !TOKEN_RESERVED_CAPABILITIES.includes(c))
}
