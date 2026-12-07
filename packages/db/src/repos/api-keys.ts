/**
 * API key storage (lane L7, PAPI-002/003): create once, look up by prefix, revoke, narrow.
 *
 * `createApiKey` returns the full value exactly once in its result. Every other function
 * returns rows through `publicView`, which has no hash, and nothing here can reconstruct
 * the value. Authentication is `authenticateKey`: parse, look up by prefix, run the pure
 * `checkKey` (constant-time hash compare, revoked, expired, principal removed), then
 * touch `last_used_*`. Revocation is a column read on every request, so it applies on the
 * next one with no cache (rule 4).
 */
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import {
  ApiKeyError,
  KEYS_PER_WORKSPACE,
  checkKey,
  generateKey,
  isWidening,
  parseKey,
  publicView,
  validateLabel,
  validateScopes,
  type KeyRefusal,
} from '@learning-hub/core/publicapi'
import { getDb, type LearningHubDB } from '../client'
import { apiKeys, type ApiKeyRow } from '../schema'
import { withTransaction } from '../transaction'

export type PublicKey = ReturnType<typeof publicView>

export function createApiKey(
  input: {
    workspaceId: string
    principalId: string
    label: string
    scopes: string[]
    expiresAt?: number | null
    now?: number
  },
  db: LearningHubDB = getDb(),
): { key: PublicKey; value: string } {
  const label = validateLabel(input.label)
  const scopes = validateScopes(input.scopes)
  const now = input.now ?? Date.now()
  if (input.expiresAt != null && input.expiresAt <= now)
    throw new ApiKeyError('key_expiry', 'The expiry date is in the past')
  const live = db
    .select({ n: sql<number>`count(*)` })
    .from(apiKeys)
    .where(and(eq(apiKeys.workspaceId, input.workspaceId), isNull(apiKeys.revokedAt)))
    .get()?.n
  if ((live ?? 0) >= KEYS_PER_WORKSPACE)
    throw new ApiKeyError('key_limit', `A workspace holds at most ${KEYS_PER_WORKSPACE} live keys`)
  const g = generateKey()
  const row: ApiKeyRow = {
    id: `key_${randomUUID().replace(/-/g, '').slice(0, 16)}`,
    workspaceId: input.workspaceId,
    principalId: input.principalId,
    label,
    prefix: g.prefix,
    hash: g.hash,
    scopes,
    expiresAt: input.expiresAt ?? null,
    lastUsedAt: null,
    lastUsedRoute: null,
    createdAt: now,
    revokedAt: null,
  }
  db.insert(apiKeys).values(row).run()
  return { key: publicView(toRecord(row)), value: g.value }
}

function toRecord(r: ApiKeyRow) {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    principalId: r.principalId,
    label: r.label,
    prefix: r.prefix,
    hash: r.hash,
    scopes: r.scopes,
    expiresAt: r.expiresAt ?? undefined,
    lastUsedAt: r.lastUsedAt ?? undefined,
    lastUsedRoute: r.lastUsedRoute ?? undefined,
    createdAt: r.createdAt,
    revokedAt: r.revokedAt ?? undefined,
  }
}

export function listApiKeys(workspaceId: string, db: LearningHubDB = getDb()): PublicKey[] {
  return db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.workspaceId, workspaceId))
    .orderBy(desc(apiKeys.createdAt))
    .all()
    .map((r) => publicView(toRecord(r)))
}

export function getApiKey(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): PublicKey | null {
  const r = db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.id, id), eq(apiKeys.workspaceId, workspaceId)))
    .get()
  return r ? publicView(toRecord(r)) : null
}

export function revokeApiKey(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): boolean {
  const r = db
    .update(apiKeys)
    .set({ revokedAt: now })
    .where(and(eq(apiKeys.id, id), eq(apiKeys.workspaceId, workspaceId), isNull(apiKeys.revokedAt)))
    .run()
  return r.changes > 0
}

/**
 * Change a key's scopes. Narrowing is always allowed; widening needs `interactive` (a
 * signed-in session, never the key itself, PAPI-003 rule 6).
 */
export function setApiKeyScopes(
  id: string,
  workspaceId: string,
  scopes: string[],
  opts: { interactive: boolean },
  db: LearningHubDB = getDb(),
): PublicKey | null {
  const cur = db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.id, id), eq(apiKeys.workspaceId, workspaceId), isNull(apiKeys.revokedAt)))
    .get()
  if (!cur) return null
  const next = validateScopes(scopes)
  if (isWidening(cur.scopes, next) && !opts.interactive)
    throw new ApiKeyError('key_session_required', 'Widening a key needs a signed-in session')
  db.update(apiKeys).set({ scopes: next }).where(eq(apiKeys.id, id)).run()
  return getApiKey(id, workspaceId, db)
}

/** Rotate in one transaction-sized step: mint a replacement with the same label and scopes, revoke the old. */
export function rotateApiKey(
  id: string,
  workspaceId: string,
  principalId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): { key: PublicKey; value: string } | null {
  const cur = db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.id, id), eq(apiKeys.workspaceId, workspaceId), isNull(apiKeys.revokedAt)))
    .get()
  if (!cur) return null
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const made = createApiKey(
      {
        workspaceId,
        principalId,
        label: cur.label,
        scopes: cur.scopes,
        expiresAt: cur.expiresAt != null && cur.expiresAt > now ? cur.expiresAt : null,
        now,
      },
      t,
    )
    revokeApiKey(id, workspaceId, t, now)
    return made
  }, db)
}

export type AuthResult = { ok: true; key: PublicKey } | { ok: false; refusal: KeyRefusal }

/** Authenticate a presented key. `principalActive` is answered by the membership repo. */
export function authenticateKey(
  presented: string,
  ctx: {
    route: string
    now?: number
    principalActive: (workspaceId: string, principalId: string) => boolean
  },
  db: LearningHubDB = getDb(),
): AuthResult {
  const now = ctx.now ?? Date.now()
  const parsed = parseKey(presented)
  if (!parsed) return { ok: false, refusal: 'malformed' }
  const row = db.select().from(apiKeys).where(eq(apiKeys.prefix, parsed.prefix)).get() ?? null
  const rec = row ? toRecord(row) : null
  const verdict = checkKey(presented, rec, {
    now,
    principalActive: row ? ctx.principalActive(row.workspaceId, row.principalId) : false,
  })
  if (!verdict.ok) return verdict
  db.update(apiKeys)
    .set({ lastUsedAt: now, lastUsedRoute: ctx.route.slice(0, 200) })
    .where(eq(apiKeys.id, row!.id))
    .run()
  return {
    ok: true,
    key: publicView(toRecord({ ...row!, lastUsedAt: now, lastUsedRoute: ctx.route })),
  }
}
