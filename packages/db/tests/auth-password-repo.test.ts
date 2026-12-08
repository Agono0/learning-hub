/**
 * The password a step-up proof is verified against (migration 818, #8506).
 *
 * What this file holds: the right password verifies and the wrong one does not, an account with no
 * password is a separate answer from a wrong one (one is a setup step, the other is an attempt that
 * counts toward the lock), a replaced password replaces rather than adds, two accounts never verify
 * against each other's row, and the salt is per row so the same password twice is two different
 * hashes.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  clearPassword,
  hasPassword,
  setPassword,
  verifyPassword,
} from '../src/repos/auth-password'

let db: LearningHubDB

const ALPHA = 'actor_alpha_0123456789'
const BETA = 'actor_beta_0123456789'
const PASSWORD = 'a passphrase long enough to keep'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-authpassword-')), 'a.db') })
  setDb(db)
})

describe('an account with no password', () => {
  it('says so, rather than saying the password was wrong', () => {
    expect(hasPassword(ALPHA)).toBe(false)
    expect(verifyPassword({ actorId: ALPHA, password: PASSWORD })).toEqual({
      ok: false,
      reason: 'no_password',
    })
  })
})

describe('a password that was set', () => {
  it('verifies with the right one and refuses the wrong one', () => {
    const set = setPassword({ actorId: ALPHA, password: PASSWORD })
    expect(set.replaced).toBe(false)
    expect(hasPassword(ALPHA)).toBe(true)
    expect(verifyPassword({ actorId: ALPHA, password: PASSWORD })).toEqual({ ok: true })
    expect(verifyPassword({ actorId: ALPHA, password: `${PASSWORD}!` })).toEqual({
      ok: false,
      reason: 'mismatch',
    })
  })

  it('does not verify another account, even with the same password', () => {
    setPassword({ actorId: BETA, password: PASSWORD })
    // Each row is its own salt and hash, so BETA's row verifies BETA and nothing else. The point of
    // the assertion is that the lookup is by actor: a bug that ignored `actorId` would pass both.
    expect(verifyPassword({ actorId: BETA, password: PASSWORD })).toEqual({ ok: true })
    clearPassword(BETA)
    expect(verifyPassword({ actorId: BETA, password: PASSWORD })).toEqual({
      ok: false,
      reason: 'no_password',
    })
  })

  it('records the cost beside the hash, so a later cost change can still verify this row', () => {
    const row = db.$client
      .prepare('SELECT salt, hash, params FROM auth_passwords WHERE actor_id = ?')
      .get(ALPHA) as { salt: string; hash: string; params: string }
    expect(row.params).toBe('scrypt$32768$8$1$64')
    expect(row.salt.length).toBeGreaterThan(0)
    expect(row.hash.length).toBeGreaterThan(0)
  })

  it('replaces rather than adding a second row, and keeps the first set time', () => {
    const before = db.$client
      .prepare('SELECT created_at, salt FROM auth_passwords WHERE actor_id = ?')
      .get(ALPHA) as { created_at: string; salt: string }
    const replaced = setPassword({ actorId: ALPHA, password: 'another passphrase entirely' })
    expect(replaced.replaced).toBe(true)
    const rows = db.$client
      .prepare('SELECT created_at, salt FROM auth_passwords WHERE actor_id = ?')
      .all(ALPHA) as { created_at: string; salt: string }[]
    expect(rows).toHaveLength(1)
    expect(rows[0]!.created_at).toBe(before.created_at)
    // A new salt every time, so two hashes of the same password are not the same string.
    expect(rows[0]!.salt).not.toBe(before.salt)
    expect(verifyPassword({ actorId: ALPHA, password: 'another passphrase entirely' })).toEqual({
      ok: true,
    })
    expect(verifyPassword({ actorId: ALPHA, password: PASSWORD })).toEqual({
      ok: false,
      reason: 'mismatch',
    })
  })

  it('refuses a password the policy rejects, and changes nothing', () => {
    expect(() => setPassword({ actorId: ALPHA, password: 'short' })).toThrow(/at least 12/)
    expect(verifyPassword({ actorId: ALPHA, password: 'another passphrase entirely' })).toEqual({
      ok: true,
    })
  })

  it('can be cleared, and then the account answers no_password again', () => {
    expect(clearPassword(ALPHA)).toBe(true)
    expect(hasPassword(ALPHA)).toBe(false)
    expect(verifyPassword({ actorId: ALPHA, password: 'another passphrase entirely' })).toEqual({
      ok: false,
      reason: 'no_password',
    })
    // Clearing twice is not an error: the second answer is that there was nothing to clear.
    expect(clearPassword(ALPHA)).toBe(false)
  })
})
