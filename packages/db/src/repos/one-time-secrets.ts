/**
 * One time secrets repository (migration 325, specs 27.55 and 27.99, ENC-540 to ENC-549).
 *
 * Storage only. The header rules live in `@learning-hub/core/private-vault/one-time`: the limit and the
 * expiry choices, the state a header is in, and the claim that moves the count before anything is
 * decrypted. `ciphertext` is opaque here because the item key lives in the link fragment, so the
 * service never holds it.
 *
 * Every function takes the owner id and filters by it, so another owner's row is the same as a row that
 * does not exist. A claim is a compare-and-set on `read_count`: two parallel claims of the last read
 * give one success and one refusal (ENC-542 rule 6).
 */
import { and, eq } from 'drizzle-orm'
import {
  claimRead,
  createOneTimeHeader,
  oneTimeReadRecord,
  oneTimeState,
  revokeOneTime,
  type ExpiryChoice,
  type OneTimeHeader,
  type ReadLimit,
} from '@learning-hub/core/private-vault/one-time'
import { getDb, type LearningHubDB } from '../client'
import { oneTimeSecrets, type OneTimeSecretRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

export type ClaimRefusalReason = 'used' | 'expired' | 'revoked' | 'not_found'

export interface CreateOneTimeSecretInput {
  ownerId: string
  ciphertext: string
  readLimit?: ReadLimit
  expiry?: ExpiryChoice
  title?: string | null
}

function newId(): string {
  return `ots_${globalThis.crypto.randomUUID().replace(/-/g, '')}`
}

function limitFromRow(row: OneTimeSecretRow): ReadLimit {
  if (row.readLimit === 'unlimited') return 'unlimited'
  const n = Number(row.readLimit)
  return n === 3 ? 3 : 1
}

function headerOf(row: OneTimeSecretRow): OneTimeHeader {
  return {
    itemId: row.id,
    readLimit: limitFromRow(row),
    readCount: row.readCount,
    expiresAt: new Date(row.expiresAt).toISOString(),
    revokedAt: row.revokedAt === null ? null : new Date(row.revokedAt).toISOString(),
    usedAt: row.usedAt === null ? null : new Date(row.usedAt).toISOString(),
    title: row.title,
  }
}

function isoToMs(value: string | null): number | null {
  return value === null ? null : Date.parse(value)
}

/** Create a secret. The caller has already encrypted the content; this stores the header and the blob. */
export function createOneTimeSecret(
  input: CreateOneTimeSecretInput,
  opts: Opts = {},
): { row: OneTimeSecretRow; header: OneTimeHeader } {
  const now = opts.now ?? new Date()
  const header = createOneTimeHeader({
    itemId: newId(),
    readLimit: input.readLimit,
    expiry: input.expiry,
    now,
  })
  const db = opts.db ?? getDb()
  const row = db
    .insert(oneTimeSecrets)
    .values({
      id: header.itemId,
      ownerId: input.ownerId,
      title: input.title ?? null,
      readLimit: String(header.readLimit),
      readCount: 0,
      ciphertext: input.ciphertext,
      expiresAt: Date.parse(header.expiresAt),
      createdAt: now.getTime(),
    })
    .returning()
    .all()[0]!
  return { row, header }
}

export function getOneTimeSecretById(id: string, opts: Opts = {}): OneTimeSecretRow | undefined {
  const db = opts.db ?? getDb()
  return db.select().from(oneTimeSecrets).where(eq(oneTimeSecrets.id, id)).all()[0]
}

export function getOneTimeSecret(
  ownerId: string,
  id: string,
  opts: Opts = {},
): OneTimeSecretRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(oneTimeSecrets)
    .where(and(eq(oneTimeSecrets.ownerId, ownerId), eq(oneTimeSecrets.id, id)))
    .all()[0]
}

export interface ClaimedRead {
  ok: true
  row: OneTimeSecretRow
  header: OneTimeHeader
}

export type ClaimOneTimeReadResult = ClaimedRead | { ok: false; reason: ClaimRefusalReason }

/**
 * Claim one read. The count is compared and moved in one statement, so a reader cannot fetch the key
 * without counting and two parallel claims cannot both win.
 */
export function claimOneTimeRead(
  ownerId: string,
  id: string,
  opts: Opts = {},
): ClaimOneTimeReadResult {
  const now = opts.now ?? new Date()
  const db = opts.db ?? getDb()
  const row = getOneTimeSecret(ownerId, id, { db, now })
  if (!row) return { ok: false, reason: 'not_found' }
  const seen = headerOf(row)
  const claim = claimRead(seen, now)
  if (!claim.ok) return { ok: false, reason: claim.refusal ?? 'used' }
  const next = claim.header!
  const record = oneTimeReadRecord(now)
  const res = db
    .update(oneTimeSecrets)
    .set({
      readCount: next.readCount,
      usedAt: isoToMs(next.usedAt),
      lastReadAt: Date.parse(record.readAt),
    })
    .where(
      and(
        eq(oneTimeSecrets.ownerId, ownerId),
        eq(oneTimeSecrets.id, id),
        eq(oneTimeSecrets.readCount, seen.readCount),
      ),
    )
    .run()
  if (res.changes === 0) return { ok: false, reason: 'used' }
  const updated = getOneTimeSecret(ownerId, id, { db, now })!
  return { ok: true, row: updated, header: headerOf(updated) }
}

/**
 * Claim a read from the link alone. This is the public path: the id plus the fragment is the
 * capability, so there is no owner filter, and the same compare-and-set protects the last read.
 */
export function claimOneTimeReadById(id: string, opts: Opts = {}): ClaimOneTimeReadResult {
  const now = opts.now ?? new Date()
  const db = opts.db ?? getDb()
  const row = getOneTimeSecretById(id, { db, now })
  if (!row) return { ok: false, reason: 'not_found' }
  const seen = headerOf(row)
  const claim = claimRead(seen, now)
  if (!claim.ok) return { ok: false, reason: claim.refusal ?? 'used' }
  const next = claim.header!
  const res = db
    .update(oneTimeSecrets)
    .set({
      readCount: next.readCount,
      usedAt: isoToMs(next.usedAt),
      lastReadAt: Date.parse(oneTimeReadRecord(now).readAt),
    })
    .where(and(eq(oneTimeSecrets.id, id), eq(oneTimeSecrets.readCount, seen.readCount)))
    .run()
  if (res.changes === 0) return { ok: false, reason: 'used' }
  const updated = getOneTimeSecretById(id, { db, now })!
  return { ok: true, row: updated, header: headerOf(updated) }
}

export function revokeOneTimeSecret(
  ownerId: string,
  id: string,
  opts: Opts = {},
): { ok: boolean; reason?: 'not_found' } {
  const now = opts.now ?? new Date()
  const db = opts.db ?? getDb()
  const row = getOneTimeSecret(ownerId, id, { db, now })
  if (!row) return { ok: false, reason: 'not_found' }
  const next = revokeOneTime(headerOf(row), now)
  db.update(oneTimeSecrets)
    .set({ revokedAt: isoToMs(next.revokedAt) })
    .where(and(eq(oneTimeSecrets.ownerId, ownerId), eq(oneTimeSecrets.id, id)))
    .run()
  return { ok: true }
}

/** The creator's view: the state, the count and when it was read, and no reader identity. */
export function oneTimeSecretStatus(
  ownerId: string,
  id: string,
  opts: Opts = {},
): { state: string; count: number; readAt: string | null; expiresAt: string } | undefined {
  const now = opts.now ?? new Date()
  const row = getOneTimeSecret(ownerId, id, { ...opts, now })
  if (!row) return undefined
  const header = headerOf(row)
  return {
    state: oneTimeState(header, now),
    count: row.readCount,
    readAt: row.lastReadAt === null ? null : new Date(row.lastReadAt).toISOString(),
    expiresAt: header.expiresAt,
  }
}

/**
 * Delete every secret row one owner holds (spec 27, ENC-1204 and ENC-1206 rule 4).
 *
 * The service cannot read a row's ciphertext, so deleting the row is the whole erasure on this side.
 * The erase route calls this after the key rows are gone and only when the person chose to take the
 * server copy with them, so a reset that leaves the server alone never reaches it. Returns how many
 * rows went, which is what the erase record stores as the step's row count.
 */
export function deleteOneTimeSecretsForOwner(ownerId: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const res = db.delete(oneTimeSecrets).where(eq(oneTimeSecrets.ownerId, ownerId)).run()
  return Number(res.changes ?? 0)
}
