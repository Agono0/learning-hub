/**
 * @file invites.ts
 * @description Invite token helpers for invite-only channels.
 *
 * Tokens are derived from the creator's secret (see `issueInviteToken` in
 * engine.ts) and are bearer credentials. A host that enforces invite-only
 * access stores only SHA-256 HASHES of the tokens it was told to accept, so a
 * database leak does not hand out working links and a single invite can be
 * revoked without rotating the creator's secret.
 */
import { constantTimeEqual, sha256Hex } from '../crypto-sync'
import { INVITE_TOKEN_FORMAT } from './engine'

/** Trimmed token, or null when nothing was presented. */
export function normalizeInviteToken(input: string | null | undefined): string | null {
  const token = (input ?? '').trim()
  return token === '' ? null : token
}

/** True when the token has the current `lh2.` format. */
export function isInviteTokenFormat(token: string): boolean {
  return INVITE_TOKEN_FORMAT.test(token.trim())
}

/** Stable hash a host stores instead of the token itself. */
export function hashInviteToken(token: string): string {
  return sha256Hex(token.trim())
}

/**
 * Constant-time membership check: every candidate is compared, so timing
 * does not reveal which invite (or how many) matched.
 */
export function inviteTokenMatches(token: string, hashes: readonly string[]): boolean {
  const hash = hashInviteToken(token)
  let matched = false
  for (const candidate of hashes) {
    if (constantTimeEqual(hash, candidate)) matched = true
  }
  return matched
}
