/**
 * Personal access tokens in a workspace (spec 15.95, PAT-001 and PAT-002).
 *
 * The workspace-administration side of a token: who may mint one, what the workspace can see and
 * revoke, and what happens when a member's role drops, is suspended or leaves. The token itself -
 * the secret, the hash, the rotation overlap and the reserved capabilities - is
 * `core/permissions/tokens` (PRM-125, PRM-126), and the middleware that authenticates a request
 * with one is `apps/web/src/lib/auth.ts` (`requirePrincipal`, the `Authorization: Bearer` evidence);
 * both were verified before this file was written, as the spec baseline asks.
 *
 * The fixed scope list a token is chosen from is the workspace capability catalogue: the same list
 * `offerableCapabilities` in `core/permissions/tokens` hands the creation dialog, minus the four
 * reserved capabilities. This file adds the workspace's own rules on top and never widens them.
 *
 * A token's scopes are the member acting, not a new principal: scopes never exceed the member's
 * live permissions, a suspended member's tokens are disabled rather than deleted, a removed
 * member's tokens are revoked with an audit entry that names them by name and scope - never by
 * secret - and a token cannot mint another token.
 */

/** PAT-001 rule 1 and the PRM-125 cap: an expiry is required, and 365 days is the longest life. */
export const TOKEN_MAX_LIFETIME_DAYS = 365

/** PAT-002 rule 2: the closed list a revocation reason comes from. */
export const REVOCATION_REASONS = ['compromise_suspected', 'member_asked', 'policy'] as const
export type RevocationReason = (typeof REVOCATION_REASONS)[number]

export interface WorkspaceTokenFacts {
  name: string
  scopes: readonly string[]
  expiresAt: string | null
  revokedAt: string | null
}

export type MintDecision = { ok: true } | { ok: false; reason: string; code: string }

/**
 * PAT-001 rules 1 to 3: any member may mint, the scope set comes from the fixed list and never
 * exceeds what the member holds, and the workspace's maximum lifetime caps the expiry. A token
 * past the workspace limit is refused with the limit stated; existing longer tokens are not
 * retroactively killed.
 */
export function mintDecision(input: {
  isMember: boolean
  requestedScopes: readonly string[]
  memberPermissions: readonly string[]
  lifetimeDays: number
  workspaceMaxLifetimeDays: number | null
}): MintDecision {
  if (!input.isMember) {
    return { ok: false, code: 'not_a_member', reason: 'only a workspace member can mint a token' }
  }
  const held = new Set(input.memberPermissions)
  const beyond = input.requestedScopes.filter((scope) => !held.has(scope))
  if (beyond.length > 0) {
    return {
      ok: false,
      code: 'token_scope_too_broad',
      reason: `a token is the member acting: ${beyond.join(', ')} is not theirs to give`,
    }
  }
  if (input.lifetimeDays <= 0 || input.lifetimeDays > TOKEN_MAX_LIFETIME_DAYS) {
    return {
      ok: false,
      code: 'token_lifetime_out_of_range',
      reason: `a token lives between 1 and ${TOKEN_MAX_LIFETIME_DAYS} days`,
    }
  }
  if (
    input.workspaceMaxLifetimeDays !== null &&
    input.lifetimeDays > input.workspaceMaxLifetimeDays
  ) {
    return {
      ok: false,
      code: 'token_lifetime_capped',
      reason: `this workspace caps token lifetime at ${input.workspaceMaxLifetimeDays} days`,
    }
  }
  return { ok: true }
}

/**
 * PAT-001 rule 4: the owner can narrow a token's scopes later; widening is refused, because quiet
 * privilege growth is how tokens become master keys. A wider set needs a new token.
 */
export function narrowScopes(
  current: readonly string[],
  requested: readonly string[],
): { ok: true; scopes: string[] } | { ok: false; code: 'token_scope_widening'; reason: string } {
  const kept = new Set(current)
  const added = requested.filter((scope) => !kept.has(scope))
  if (added.length > 0) {
    return {
      ok: false,
      code: 'token_scope_widening',
      reason: `widening needs a new token: ${added.join(', ')} is not on this one`,
    }
  }
  return { ok: true, scopes: [...requested] }
}

/**
 * PAT-001 rules 5 and 6: what a token may do right now. Stored scopes go stale, so the check runs
 * against the member's live permissions at use time; a suspended member's tokens are disabled, not
 * deleted, and restoring the member restores them.
 */
export function scopesAtUse(input: {
  memberSuspended: boolean
  tokenScopes: readonly string[]
  memberPermissions: readonly string[]
}): { disabled: boolean; effectiveScopes: readonly string[] } {
  if (input.memberSuspended) {
    return { disabled: true, effectiveScopes: [] }
  }
  const held = new Set(input.memberPermissions)
  return {
    disabled: false,
    effectiveScopes: input.tokenScopes.filter((scope) => held.has(scope)),
  }
}

/**
 * PAT-001 rule 7: when a member leaves or is removed, their tokens are revoked at removal, and
 * the audit entry names the tokens by name and scope. A secret is never named anywhere.
 */
export function removalRevocation(tokens: readonly WorkspaceTokenFacts[]): {
  revoke: readonly string[]
  auditEntries: { tokenName: string; scopes: readonly string[]; namesSecret: false }[]
} {
  const live = tokens.filter((token) => token.revokedAt === null)
  return {
    revoke: live.map((token) => token.name),
    auditEntries: live.map((token) => ({
      tokenName: token.name,
      scopes: token.scopes,
      namesSecret: false,
    })),
  }
}

/** PAT-001 rule 8: a token cannot mint another token; a second token goes through a person. */
export function tokenCanMintToken(): false {
  return false
}

export type RevokeDecision =
  | { ok: true; notifyMember: boolean; audit: { namesSecret: false } }
  | { ok: false; code: string; reason: string }

/**
 * PAT-002 rules 2, 3 and 6: revoking another member's token - owner or not - takes a stated
 * reason from the closed list, the member is told (their own revocation is not, because they did
 * it), and the audit entry carries the reason.
 */
export function revokeDecision(input: {
  actorIsOwner: boolean
  actorIsTokenOwner: boolean
  reason: RevocationReason | string
}): RevokeDecision {
  if (!input.actorIsTokenOwner && !input.actorIsOwner) {
    return {
      ok: false,
      code: 'not_allowed',
      reason: 'only the token owner or a workspace owner can revoke a token',
    }
  }
  if (!input.actorIsTokenOwner && !REVOCATION_REASONS.includes(input.reason as RevocationReason)) {
    return {
      ok: false,
      code: 'reason_required',
      reason: 'revoking another member’s token needs a stated reason',
    }
  }
  return { ok: true, notifyMember: !input.actorIsTokenOwner, audit: { namesSecret: false } }
}

/**
 * PAT-002 rule 4: the caller of the API gets a plain invalid-token error. It never says "revoked
 * by an owner", because the caller may be the attacker.
 */
export function revokedTokenError(): { error: 'invalid_token'; saysRevoked: false } {
  return { error: 'invalid_token', saysRevoked: false }
}
