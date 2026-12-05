/**
 * Share links (PRM-010, PRM-011, PRM-017, PRM-018). Pure rules for the link
 * itself: the role a link may carry, expiry computed from a server clock, the
 * stored token hash, and the single "not active" answer that expiry and
 * revocation share so neither leaks that a page existed.
 *
 * The token is never stored (PRM-010 data note); only its SHA-256 hex is. The
 * table and handler are a later slice and are a new migration, number assigned
 * at implementation.
 */
import { digestHex } from '../identity-crypto'

export const LINK_ROLES = ['viewer', 'commenter'] as const
export type LinkRole = (typeof LINK_ROLES)[number]

export const LINK_EXPIRY_CHOICES = ['never', '1d', '7d', '30d'] as const
export type LinkExpiryChoice = (typeof LINK_EXPIRY_CHOICES)[number]

const DAY_MS = 86_400_000
const EXPIRY_MS: Record<Exclude<LinkExpiryChoice, 'never'>, number> = {
  '1d': DAY_MS,
  '7d': 7 * DAY_MS,
  '30d': 30 * DAY_MS,
}

/** Token length in bytes before encoding; 32 bytes is 256 bits (proposal, PRM-010). */
export const LINK_TOKEN_BYTES = 32

export type LinkRoleCheck =
  { ok: true; role: LinkRole } | { ok: false; error: 'link_role_not_allowed' }

/** PRM-011 rule 1: a link role can never be editor or above. */
export function checkLinkRole(role: string): LinkRoleCheck {
  return (LINK_ROLES as readonly string[]).includes(role)
    ? { ok: true, role: role as LinkRole }
    : { ok: false, error: 'link_role_not_allowed' }
}

/** PRM-011 rule 3: expiry is an absolute time computed from the server clock. */
export function expiryFromChoice(choice: LinkExpiryChoice, serverNowMs: number): number | null {
  return choice === 'never' ? null : serverNowMs + EXPIRY_MS[choice]
}

export function newLinkToken(random: (n: number) => Uint8Array): string {
  const bytes = random(LINK_TOKEN_BYTES)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function hashLinkToken(token: string): Promise<string> {
  return digestHex(token)
}

export interface LinkRow {
  tokenHash: string
  role: LinkRole
  expiresAtMs: number | null
  revokedAtMs: number | null
}

export type LinkResolution =
  | { active: true; role: LinkRole }
  // One shape for unknown, revoked and expired, so the page's existence is not leaked (PRM-011 rule 4).
  | { active: false }

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Resolve a presented token against stored rows. Compares hashes, not tokens. */
export async function resolveLink(
  presentedToken: string,
  rows: readonly LinkRow[],
  nowMs: number,
): Promise<LinkResolution> {
  const h = await hashLinkToken(presentedToken)
  let found: LinkRow | null = null
  for (const r of rows) if (constantTimeEqual(r.tokenHash, h)) found = r
  if (!found) return { active: false }
  if (found.revokedAtMs !== null) return { active: false }
  if (found.expiresAtMs !== null && found.expiresAtMs <= nowMs) return { active: false }
  return { active: true, role: found.role }
}

/** The state sentence of PRM-010 rule 5, as a key the UI localizes. */
export function linkStateKey(enabled: boolean): 'access.link.off' | 'access.link.on' {
  return enabled ? 'access.link.on' : 'access.link.off'
}

/** Remaining time in words for the dialog (PRM-011 rule 6). Rounds down to the unit. */
export function remainingLabel(
  expiresAtMs: number | null,
  nowMs: number,
): { unit: 'days' | 'hours' | 'minutes' | 'expired' | 'never'; n: number } {
  if (expiresAtMs === null) return { unit: 'never', n: 0 }
  const left = expiresAtMs - nowMs
  if (left <= 0) return { unit: 'expired', n: 0 }
  if (left >= DAY_MS) return { unit: 'days', n: Math.floor(left / DAY_MS) }
  if (left >= 3_600_000) return { unit: 'hours', n: Math.floor(left / 3_600_000) }
  return { unit: 'minutes', n: Math.max(1, Math.floor(left / 60_000)) }
}
