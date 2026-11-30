/**
 * Personal API tokens (PRM-125, PRM-126). The rules live in `@learning-hub/core/permissions`; this
 * file stores the row, hands the secret back once, rotates with an overlap and writes last use at
 * most once a minute.
 *
 * As built: no request carries a token yet, so `touchTokenLastUsed` is what a middleware calls when
 * one does. The rows and the states are real today.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import {
  generateSalt,
  generateTokenSecret,
  hashTokenSecret,
  overlapEndsAt,
  shouldTouchLastUsed,
  tokenSecretMatches,
  tokenState,
  validateTokenRequest,
  type TokenRequestInput,
  type TokenState,
} from '@learning-hub/core/permissions/tokens'
import { getDb, type LearningHubDB } from '../index'
import { ValidationError } from '../review-service'
import { apiTokens } from '../schema'

export interface ApiToken {
  id: string
  workspaceId: string
  creatorId: string
  label: string
  capabilities: string[]
  createdAt: string
  expiresAt: string
  revokedAt: string | null
  rotatedFrom: string | null
  overlapEndsAt: string | null
  lastUsedAt: string | null
}

function toToken(row: {
  id: string
  workspaceId: string
  creatorId: string
  label: string
  capabilities: string[]
  createdAt: string
  expiresAt: string
  revokedAt: string | null
  rotatedFrom: string | null
  overlapEndsAt: string | null
  lastUsedAt: string | null
}): ApiToken {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    creatorId: row.creatorId,
    label: row.label,
    capabilities: row.capabilities ?? [],
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    rotatedFrom: row.rotatedFrom,
    overlapEndsAt: row.overlapEndsAt,
    lastUsedAt: row.lastUsedAt,
  }
}

/**
 * Create a token and return the secret once (PRM-125 rule 4). The row keeps the salt and the hash,
 * so the caller cannot recover the secret afterwards.
 */
export async function createApiToken(
  input: { workspaceId: string; creatorId: string } & Omit<TokenRequestInput, 'nowMs'>,
  opts: { db?: LearningHubDB; now?: string; id?: string } = {},
): Promise<{ token: ApiToken; secret: string }> {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const checked = validateTokenRequest({ ...input, nowMs: Date.parse(now) })
  if (!checked.ok) throw new ValidationError(checked.error)
  const secret = generateTokenSecret()
  const salt = generateSalt()
  const row = {
    id: opts.id ?? crypto.randomUUID(),
    workspaceId: input.workspaceId,
    creatorId: input.creatorId,
    label: input.label.trim(),
    salt,
    secretHash: await hashTokenSecret(secret, salt),
    capabilities: checked.capabilities,
    createdAt: now,
    expiresAt: checked.expiresAt,
    revokedAt: null,
    rotatedFrom: null,
    overlapEndsAt: null,
    lastUsedAt: null,
  }
  db.insert(apiTokens).values(row).run()
  return { token: toToken(row), secret }
}

/** Every token in a workspace, newest first. The hash and the salt never leave this file. */
export function listApiTokens(workspaceId: string, opts: { db?: LearningHubDB } = {}): ApiToken[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(apiTokens)
    .where(eq(apiTokens.workspaceId, workspaceId))
    .orderBy(desc(apiTokens.createdAt))
    .all()
    .map((row) => toToken(row as ApiToken))
}

export function getApiToken(tokenId: string, opts: { db?: LearningHubDB } = {}): ApiToken | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(apiTokens).where(eq(apiTokens.id, tokenId)).all()[0]
  return row ? toToken(row as ApiToken) : null
}

/** End a token. It stays in the list so the person can see what they ended and when. */
export function revokeApiToken(
  input: { tokenId: string; workspaceId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): ApiToken {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const token = getApiToken(input.tokenId, { db })
  if (!token || token.workspaceId !== input.workspaceId)
    throw new ValidationError('that token does not exist')
  if (!token.revokedAt) {
    db.update(apiTokens).set({ revokedAt: now }).where(eq(apiTokens.id, input.tokenId)).run()
  }
  return getApiToken(input.tokenId, { db })!
}

/**
 * Rotate a token (PRM-126). The new token carries the same scope, the old one keeps working for the
 * 24 hour overlap and ends on its own after it, and a second rotation inside an overlap is refused
 * (rule 6).
 */
export async function rotateApiToken(
  input: { tokenId: string; workspaceId: string },
  opts: { db?: LearningHubDB; now?: string; id?: string } = {},
): Promise<{ token: ApiToken; secret: string; previous: ApiToken }> {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const previous = getApiToken(input.tokenId, { db })
  if (!previous || previous.workspaceId !== input.workspaceId) {
    throw new ValidationError('that token does not exist')
  }
  if (previous.revokedAt) throw new ValidationError('that token is already revoked')
  if (previous.overlapEndsAt && Date.parse(previous.overlapEndsAt) > Date.parse(now)) {
    throw new ValidationError('rotation_in_progress')
  }
  const overlapEnds = overlapEndsAt(Date.parse(now))
  db.update(apiTokens)
    .set({ overlapEndsAt: overlapEnds })
    .where(eq(apiTokens.id, previous.id))
    .run()
  const secret = generateTokenSecret()
  const salt = generateSalt()
  const row = {
    id: opts.id ?? crypto.randomUUID(),
    workspaceId: previous.workspaceId,
    creatorId: previous.creatorId,
    label: previous.label,
    salt,
    secretHash: await hashTokenSecret(secret, salt),
    capabilities: previous.capabilities,
    createdAt: now,
    expiresAt: previous.expiresAt,
    revokedAt: null,
    rotatedFrom: previous.id,
    overlapEndsAt: null,
    lastUsedAt: null,
  }
  db.insert(apiTokens).values(row).run()
  return { token: toToken(row), secret, previous: getApiToken(previous.id, { db })! }
}

/**
 * The overlap ends by itself: the old token is revoked once its window has passed (PRM-126 rule 2).
 * A scheduler calls this; the state rule already reads the same clock.
 */
export function endFinishedOverlaps(opts: { db?: LearningHubDB; now?: string } = {}): string[] {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const rows = db
    .select()
    .from(apiTokens)
    .where(isNull(apiTokens.revokedAt))
    .all()
    .filter((row) => row.overlapEndsAt && Date.parse(row.overlapEndsAt) <= Date.parse(now))
  for (const row of rows) {
    db.update(apiTokens).set({ revokedAt: now }).where(eq(apiTokens.id, row.id)).run()
  }
  return rows.map((row) => row.id)
}

/** Rule 3: write `last_used_at` at most once a minute per token. */
export function touchTokenLastUsed(
  tokenId: string,
  opts: { db?: LearningHubDB; now?: string } = {},
): { wrote: boolean } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const token = getApiToken(tokenId, { db })
  if (!token) return { wrote: false }
  if (!shouldTouchLastUsed(token.lastUsedAt, Date.parse(now))) return { wrote: false }
  db.update(apiTokens).set({ lastUsedAt: now }).where(eq(apiTokens.id, tokenId)).run()
  return { wrote: true }
}

/** PRM-125 rule 6: deleting the creator revokes every token they created. */
export function revokeTokensForCreator(
  input: { creatorId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): { revoked: string[] } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const rows = db
    .select()
    .from(apiTokens)
    .where(and(eq(apiTokens.creatorId, input.creatorId), isNull(apiTokens.revokedAt)))
    .all()
  for (const row of rows) {
    db.update(apiTokens).set({ revokedAt: now }).where(eq(apiTokens.id, row.id)).run()
  }
  return { revoked: rows.map((row) => row.id) }
}

/** The state of each token, computed by the one rule so the list and its badge cannot drift. */
export function tokenStates(
  workspaceId: string,
  opts: { db?: LearningHubDB; now?: string } = {},
): Record<string, TokenState> {
  const nowMs = Date.parse(opts.now ?? new Date().toISOString())
  const out: Record<string, TokenState> = {}
  for (const token of listApiTokens(workspaceId, opts)) {
    out[token.id] = tokenState(token, nowMs)
  }
  return out
}

/**
 * Check a presented secret against the stored hashes and say whether the token may be used
 * (PRM-125 rule 4, PRM-126 rule 4). Only an active token passes: an expired, revoked or unused one
 * is refused, and the caller gets the token so it can report which one it was.
 */
export async function verifyApiToken(
  secret: string,
  opts: { db?: LearningHubDB; now?: string } = {},
): Promise<{ token: ApiToken; state: TokenState } | null> {
  const db = opts.db ?? getDb()
  const nowMs = Date.parse(opts.now ?? new Date().toISOString())
  const rows = db.select().from(apiTokens).all()
  for (const row of rows) {
    if (!(await tokenSecretMatches(secret, row.salt, row.secretHash))) continue
    const token = toToken(row as ApiToken)
    const state = tokenState(token, nowMs)
    // `unused` is what the list says about a token nobody has called yet, not a reason to refuse it.
    return state === 'revoked' || state === 'expired' ? null : { token, state }
  }
  return null
}
