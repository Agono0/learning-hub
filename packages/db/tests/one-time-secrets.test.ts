/** One time secrets (spec 27.55 and 27.99, ENC-540 to ENC-549): migration 329 and the repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { oneTimeSecretsMigration } from '../src/migrations/329-one-time-secrets'
import {
  claimOneTimeRead,
  createOneTimeSecret,
  getOneTimeSecret,
  oneTimeSecretStatus,
  revokeOneTimeSecret,
} from '../src/repos/one-time-secrets'

const OWNER = 'usr_owner'
const OTHER = 'usr_other'
const NOW = new Date('2026-12-01T12:00:00.000Z')

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'onetimesecrets-')), 'db.sqlite') })
}

describe('migration 329', () => {
  it('is registered and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS).toContain(oneTimeSecretsMigration)
    expect(oneTimeSecretsMigration.id).toBe(329)
  })
})

describe('one time secrets repository', () => {
  beforeEach(async () => {
    await setup()
  })

  it('stores a secret with the default limit and a one day expiry', () => {
    const { row } = createOneTimeSecret({ ownerId: OWNER, ciphertext: 'ct' }, { now: NOW })
    expect(row.readLimit).toBe('1')
    expect(row.readCount).toBe(0)
    expect(row.expiresAt).toBe(NOW.getTime() + 86_400_000)
    expect(row.revokedAt).toBeNull()
    expect(row.usedAt).toBeNull()
    expect(getOneTimeSecret(OWNER, row.id)?.ciphertext).toBe('ct')
  })

  it('gives one read for the default limit and refuses the second', () => {
    const { row } = createOneTimeSecret({ ownerId: OWNER, ciphertext: 'ct' }, { now: NOW })
    const first = claimOneTimeRead(OWNER, row.id, { now: NOW })
    expect(first.ok).toBe(true)
    if (!first.ok) throw new Error('expected a claim')
    expect(first.header.readCount).toBe(1)
    expect(claimOneTimeRead(OWNER, row.id, { now: NOW })).toEqual({ ok: false, reason: 'used' })
    expect(oneTimeSecretStatus(OWNER, row.id, { now: NOW })).toEqual({
      state: 'used',
      count: 1,
      readAt: NOW.toISOString(),
      expiresAt: '2026-12-02T12:00:00.000Z',
    })
  })

  it('gives three reads when the creator asks for three', () => {
    const { row } = createOneTimeSecret(
      { ownerId: OWNER, ciphertext: 'ct', readLimit: 3 },
      { now: NOW },
    )
    for (let i = 0; i < 3; i += 1) {
      expect(claimOneTimeRead(OWNER, row.id, { now: NOW }).ok).toBe(true)
    }
    expect(claimOneTimeRead(OWNER, row.id, { now: NOW })).toEqual({ ok: false, reason: 'used' })
  })

  it('keeps another owner out as if the row did not exist', () => {
    const { row } = createOneTimeSecret({ ownerId: OWNER, ciphertext: 'ct' }, { now: NOW })
    expect(claimOneTimeRead(OTHER, row.id, { now: NOW })).toEqual({
      ok: false,
      reason: 'not_found',
    })
    expect(getOneTimeSecret(OTHER, row.id)).toBeUndefined()
    expect(oneTimeSecretStatus(OTHER, row.id, { now: NOW })).toBeUndefined()
  })

  it('refuses a claim after revocation and keeps the first revocation time', () => {
    const { row } = createOneTimeSecret({ ownerId: OWNER, ciphertext: 'ct' }, { now: NOW })
    expect(revokeOneTimeSecret(OWNER, row.id, { now: NOW })).toEqual({ ok: true })
    expect(revokeOneTimeSecret(OWNER, row.id, { now: new Date(NOW.getTime() + 1000) })).toEqual({
      ok: true,
    })
    expect(getOneTimeSecret(OWNER, row.id)?.revokedAt).toBe(NOW.getTime())
    expect(claimOneTimeRead(OWNER, row.id, { now: NOW })).toEqual({ ok: false, reason: 'revoked' })
  })

  it('refuses a claim after the expiry', () => {
    const { row } = createOneTimeSecret(
      { ownerId: OWNER, ciphertext: 'ct', expiry: 'one_hour' },
      { now: NOW },
    )
    const later = new Date(NOW.getTime() + 3_600_000)
    expect(claimOneTimeRead(OWNER, row.id, { now: later })).toEqual({
      ok: false,
      reason: 'expired',
    })
  })

  it('reports a status with no reader identity', () => {
    const { row } = createOneTimeSecret({ ownerId: OWNER, ciphertext: 'ct' }, { now: NOW })
    claimOneTimeRead(OWNER, row.id, { now: NOW })
    const status = oneTimeSecretStatus(OWNER, row.id, { now: NOW })!
    expect(Object.keys(status).sort()).toEqual(['count', 'expiresAt', 'readAt', 'state'])
  })
})
