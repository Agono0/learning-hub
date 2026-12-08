/**
 * The account password a step-up proof is verified against (#8506, #3127).
 *
 * A proof row is a security fact the money gate reads later, so it may only be written after
 * something checked a credential. This is that check: scrypt from `node:crypto`, a per-row salt, the
 * cost recorded beside the hash, and a constant-time comparison. No dependency and no scheme of our
 * own.
 *
 * Cost: N=32768, r=8, p=1, 64-byte output, which is about 33.5 MiB of memory and a fraction of a
 * second on a laptop - high enough that a stolen hash is expensive to attack, low enough that a
 * person does not notice the dialog. `maxmem` has to be raised to fit it, because node's default
 * ceiling is 32 MiB and scrypt would refuse the parameters rather than run them.
 *
 * The cost lives in the row (`scrypt$N$r$p$keylen`) so it can change: a future `setPassword` with a
 * higher cost writes the new string, and `verifyPassword` reads the string the row was made with,
 * which is what keeps old rows verifiable instead of silently wrong.
 */
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { passwordProblem, passwordProblemMessage } from '@learning-hub/core/auth/index'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { authPasswords } from '../schema'

interface StoredCost {
  N: number
  r: number
  p: number
  keylen: number
}

/** The cost a new hash is made with. Recorded per row, never assumed when verifying. */
const COST: StoredCost = { N: 32768, r: 8, p: 1, keylen: 64 }
const SALT_BYTES = 16
/** 128 * N * r is 33.5 MiB for the cost above, over node's 32 MiB default. */
const MAXMEM = 64 * 1024 * 1024

function formatCost(cost: StoredCost): string {
  return `scrypt$${cost.N}$${cost.r}$${cost.p}$${cost.keylen}`
}

/** A cost string this module can read, or null. A row it cannot read is a mismatch, never a pass. */
function parseCost(text: string): StoredCost | null {
  const parts = text.split('$')
  if (parts.length !== 5 || parts[0] !== 'scrypt') return null
  const [N, r, p, keylen] = parts.slice(1).map((part) => Number(part))
  if (![N, r, p, keylen].every((n) => typeof n === 'number' && Number.isInteger(n) && n > 0))
    return null
  return { N: N as number, r: r as number, p: p as number, keylen: keylen as number }
}

function derive(password: string, salt: Buffer, cost: StoredCost): Buffer {
  return scryptSync(password.normalize('NFKC'), salt, cost.keylen, {
    N: cost.N,
    r: cost.r,
    p: cost.p,
    maxmem: MAXMEM,
  })
}

/** Set or replace the password. The policy is `passwordProblem`, so the CLI and the route agree. */
export function setPassword(
  input: { actorId: string; password: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): { updatedAt: string; replaced: boolean } {
  const db = opts.db ?? getDb()
  const actorId = input.actorId.trim()
  if (!actorId) throw new ValidationError('actorId is required')
  const problem = passwordProblem({ password: input.password, actorId })
  if (problem) throw new ValidationError(passwordProblemMessage(problem))
  const now = opts.now ?? new Date().toISOString()
  const salt = randomBytes(SALT_BYTES)
  const hash = derive(input.password, salt, COST)
  const existing = db
    .select()
    .from(authPasswords)
    .where(eq(authPasswords.actorId, actorId))
    .all()[0]
  const row = {
    actorId,
    salt: salt.toString('base64'),
    hash: hash.toString('base64'),
    params: formatCost(COST),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  db.insert(authPasswords)
    .values(row)
    .onConflictDoUpdate({
      target: authPasswords.actorId,
      set: { salt: row.salt, hash: row.hash, params: row.params, updatedAt: now },
    })
    .run()
  return { updatedAt: now, replaced: Boolean(existing) }
}

/** Whether this actor has a password at all. The absence is a state the route reports by name. */
export function hasPassword(actorId: string, opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  return Boolean(
    db
      .select({ actorId: authPasswords.actorId })
      .from(authPasswords)
      .where(eq(authPasswords.actorId, actorId))
      .all()[0],
  )
}

export type VerifyPasswordResult = { ok: true } | { ok: false; reason: 'no_password' | 'mismatch' }

/**
 * Check a password. `no_password` is separated from `mismatch` on purpose: one is a setup step the
 * person has to be told about, the other is an attempt that counts toward the lock.
 */
export function verifyPassword(
  input: { actorId: string; password: string },
  opts: { db?: LearningHubDB } = {},
): VerifyPasswordResult {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(authPasswords)
    .where(eq(authPasswords.actorId, input.actorId))
    .all()[0]
  if (!row) return { ok: false, reason: 'no_password' }
  const cost = parseCost(row.params)
  if (!cost) return { ok: false, reason: 'mismatch' }
  const expected = Buffer.from(row.hash, 'base64')
  const actual = derive(input.password, Buffer.from(row.salt, 'base64'), cost)
  if (expected.length !== actual.length) return { ok: false, reason: 'mismatch' }
  return timingSafeEqual(expected, actual) ? { ok: true } : { ok: false, reason: 'mismatch' }
}

/** Remove the password. Money actions refuse again until a new one is set. */
export function clearPassword(
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const existed = hasPassword(actorId, { db })
  if (existed) db.delete(authPasswords).where(eq(authPasswords.actorId, actorId)).run()
  return existed
}
