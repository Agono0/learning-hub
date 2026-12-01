/**
 * Personal access tokens in a workspace (spec 15.95, PAT-001 and PAT-002).
 *
 * The workspace's side of a token: who may mint one, what a token may do, when it stops working. Token
 * authentication itself is the platform's, and the suspension rule that disables a token is the security
 * lane's; this module owns the policy that sits between them and is pure, so every rule can be tested
 * without a database or a session.
 */

/** The fixed scope list. A scope a member cannot exercise is not mintable (PAT-001 rule 2). */
export const TOKEN_SCOPES = [
  'workspace.read',
  'workspace.export',
  'members.read',
  'billing.read',
  'content.write',
] as const

export type TokenScope = (typeof TOKEN_SCOPES)[number]

/** Each scope names the capability a member must hold for it, evaluated at use time (PAT-001 rule 5). */
export const TOKEN_SCOPE_CAPABILITY: Record<TokenScope, string> = {
  'workspace.read': 'workspace.read',
  'workspace.export': 'workspace.export',
  'members.read': 'members.read',
  'billing.read': 'billing.read',
  'content.write': 'content.write',
}

/** Longest name a token may carry, so the owner list stays readable. */
export const TOKEN_NAME_MAX_CHARS = 60

/** A token unused for this long is shown as stale (PAT-001 rule 9). */
export const TOKEN_STALE_AFTER_DAYS = 90

/** Reasons an owner may revoke another member's token (PAT-002 rule 2). */
export const TOKEN_REVOCATION_REASONS = ['compromise-suspected', 'member-asked', 'policy'] as const

export type TokenRevocationReason = (typeof TOKEN_REVOCATION_REASONS)[number]

export interface TokenOwner {
  id: string
  /** Live capabilities of the member right now, never a stored snapshot (PAT-001 rule 5). */
  capabilities: readonly string[]
  suspended: boolean
  present: boolean
}

export interface WorkspaceToken {
  id: string
  memberId: string
  name: string
  scopes: readonly TokenScope[]
  /** Epoch milliseconds, or null when the workspace sets no maximum and the owner chose none. */
  expiresAtMs: number | null
  createdAtMs: number
  lastUsedAtMs: number | null
  revokedAtMs: number | null
  /** Set when a suspension disabled the token; a disabled token is not a revoked one (PAT-001 rule 6). */
  disabledAtMs: number | null
}

export interface TokenPolicy {
  /** Workspace maximum lifetime in days; null means no workspace maximum (PAT-001 rule 3). */
  maxLifetimeDays: number | null
}

export interface MintTokenInput {
  owner: TokenOwner
  /** How the mint is authenticated: a member session, or another token (PAT-001 rule 8). */
  actorKind: 'session' | 'token'
  name: string
  scopes: readonly string[]
  expiresAtMs: number | null
  nowMs: number
  policy: TokenPolicy
}

export type MintTokenResult =
  | { ok: true; token: Omit<WorkspaceToken, 'id' | 'createdAtMs'>; secretShownOnce: true }
  | { ok: false; reason: string; message: string }

/** A token cannot mint a token; automation that needs a second token goes through a human (rule 8). */
export function mintToken(input: MintTokenInput): MintTokenResult {
  if (input.actorKind === 'token') {
    return {
      ok: false,
      reason: 'token-cannot-mint',
      message: 'A token cannot create another token. Mint it from a signed-in session.',
    }
  }
  const name = input.name.trim()
  if (name === '' || [...name].length > TOKEN_NAME_MAX_CHARS) {
    return {
      ok: false,
      reason: 'bad-name',
      message: `Give the token a name of 1 to ${TOKEN_NAME_MAX_CHARS} characters.`,
    }
  }
  const scopes = input.scopes as readonly TokenScope[]
  const unknown = scopes.filter((s) => !TOKEN_SCOPES.includes(s))
  if (scopes.length === 0 || unknown.length > 0) {
    return {
      ok: false,
      reason: 'bad-scopes',
      message:
        scopes.length === 0
          ? 'Choose at least one scope.'
          : `These scopes do not exist: ${unknown.join(', ')}.`,
    }
  }
  const beyond = scopes.filter((s) => !input.owner.capabilities.includes(TOKEN_SCOPE_CAPABILITY[s]))
  if (beyond.length > 0) {
    return {
      ok: false,
      reason: 'scope-beyond-member',
      message: `You cannot mint a token that does what you cannot do: ${beyond.join(', ')}.`,
    }
  }
  if (input.policy.maxLifetimeDays !== null) {
    if (input.expiresAtMs === null) {
      return {
        ok: false,
        reason: 'expiry-required',
        message: `This workspace requires an expiry of at most ${input.policy.maxLifetimeDays} days.`,
      }
    }
    const limitMs = input.nowMs + input.policy.maxLifetimeDays * 86_400_000
    if (input.expiresAtMs > limitMs) {
      return {
        ok: false,
        reason: 'beyond-max-lifetime',
        message: `This workspace limits a token to ${input.policy.maxLifetimeDays} days.`,
      }
    }
  }
  if (input.expiresAtMs !== null && input.expiresAtMs <= input.nowMs) {
    return { ok: false, reason: 'expired-at-mint', message: 'Choose an expiry in the future.' }
  }
  return {
    ok: true,
    secretShownOnce: true,
    token: {
      memberId: input.owner.id,
      name,
      scopes,
      expiresAtMs: input.expiresAtMs,
      lastUsedAtMs: null,
      revokedAtMs: null,
      disabledAtMs: null,
    },
  }
}

export type TokenUseVerdict =
  | { allowed: true; scopes: readonly TokenScope[] }
  | {
      allowed: false
      reason: 'revoked' | 'disabled' | 'expired' | 'member-absent'
      message: string
    }

/**
 * Evaluate a token at the moment of use. Stored scopes are the ceiling, the member's live capabilities are
 * the floor: a role drop narrows a token without touching it (PAT-001 rule 5), and a suspension disables
 * rather than deletes (rule 6).
 */
export function evaluateTokenUse(input: {
  token: WorkspaceToken
  owner: TokenOwner
  nowMs: number
}): TokenUseVerdict {
  const { token, owner, nowMs } = input
  if (token.revokedAtMs !== null) {
    return { allowed: false, reason: 'revoked', message: 'This token was revoked.' }
  }
  if (!owner.present) {
    return {
      allowed: false,
      reason: 'member-absent',
      message: 'This token belonged to a member who has left the workspace.',
    }
  }
  if (token.disabledAtMs !== null || owner.suspended) {
    return {
      allowed: false,
      reason: 'disabled',
      message: 'This token is disabled while the member is suspended.',
    }
  }
  if (token.expiresAtMs !== null && token.expiresAtMs <= nowMs) {
    return { allowed: false, reason: 'expired', message: 'This token has expired.' }
  }
  const scopes = token.scopes.filter((s) => owner.capabilities.includes(TOKEN_SCOPE_CAPABILITY[s]))
  return { allowed: true, scopes }
}

export type NarrowResult =
  { ok: true; token: WorkspaceToken } | { ok: false; reason: 'widening'; message: string }

/** Narrowing is allowed; widening needs a new token (PAT-001 rule 4). */
export function narrowTokenScopes(
  token: WorkspaceToken,
  next: readonly TokenScope[],
): NarrowResult {
  const added = next.filter((s) => !token.scopes.includes(s))
  if (added.length > 0) {
    return {
      ok: false,
      reason: 'widening',
      message: `A token cannot gain scopes. Mint a new token for ${added.join(', ')}.`,
    }
  }
  return { ok: true, token: { ...token, scopes: next } }
}

/** A suspension disables and a restoration re-enables; neither deletes (PAT-001 rule 6). */
export function applySuspensionToToken(token: WorkspaceToken, nowMs: number): WorkspaceToken {
  return token.disabledAtMs === null ? { ...token, disabledAtMs: nowMs } : token
}

export function restoreAfterSuspension(token: WorkspaceToken): WorkspaceToken {
  return token.disabledAtMs === null ? token : { ...token, disabledAtMs: null }
}

export interface TokenRevocation {
  tokenId: string
  tokenName: string
  scopes: readonly TokenScope[]
  reason: TokenRevocationReason | 'member-removed'
  note?: string
}

/** Removal revokes every token, and the audit names name and scopes, never a secret (rule 7). */
export function revokeAllForRemoval(tokens: readonly WorkspaceToken[]): TokenRevocation[] {
  return tokens
    .filter((t) => t.revokedAtMs === null)
    .map((t) => ({
      tokenId: t.id,
      tokenName: t.name,
      scopes: t.scopes,
      reason: 'member-removed' as const,
    }))
}

/** An owner revoking someone else's token states a reason from the short list (PAT-002 rule 2). */
export function describeOwnerRevocation(input: {
  token: WorkspaceToken
  reason: string
  note?: string
}): TokenRevocation {
  if (!TOKEN_REVOCATION_REASONS.includes(input.reason as TokenRevocationReason)) {
    throw new Error(`Revocation needs a stated reason: ${TOKEN_REVOCATION_REASONS.join(', ')}.`)
  }
  return {
    tokenId: input.token.id,
    tokenName: input.token.name,
    scopes: input.token.scopes,
    reason: input.reason as TokenRevocationReason,
    ...(input.note ? { note: input.note } : {}),
  }
}

export interface TokenListRow {
  memberId: string
  tokenName: string
  scopes: readonly TokenScope[]
  expiresAtMs: number | null
  lastUsedAtMs: number | null
  createdAtMs: number
  stale: boolean
}

/** The owner's list: no secret, ever, and stale tokens are visibly stale (PAT-001 rule 9). */
export function tokenListRow(token: WorkspaceToken, nowMs: number): TokenListRow {
  const last = token.lastUsedAtMs ?? token.createdAtMs
  return {
    memberId: token.memberId,
    tokenName: token.name,
    scopes: token.scopes,
    expiresAtMs: token.expiresAtMs,
    lastUsedAtMs: token.lastUsedAtMs,
    createdAtMs: token.createdAtMs,
    stale: nowMs - last >= TOKEN_STALE_AFTER_DAYS * 86_400_000,
  }
}
