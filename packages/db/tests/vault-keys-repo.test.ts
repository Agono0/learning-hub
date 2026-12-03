/**
 * Vault key store (migrations 313-315; spec 27 ENC-032, ENC-060, ENC-066, ENC-067): the key ring is
 * stored and loaded as one unit, a half ring reads as not set up, the settings singleton has defaults,
 * the shred log survives, and all three tables are device-local (never synced, never in a backup).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { vaultKeyRecordsMigration } from '../src/migrations/313-vault-key-records'
import { vaultSecuritySettingsMigration } from '../src/migrations/314-vault-security-settings'
import { vaultShredLogMigration } from '../src/migrations/315-vault-shred-log'
import { DEVICE_LOCAL_TABLES } from '../src/backup'
import { initDb, type LearningHubDB } from '../src/index'
import {
  appendShredLog,
  confirmRecovery,
  getSecuritySettings,
  isVaultSetUp,
  listShredLog,
  listVaultIds,
  loadKeyRing,
  recordUpgradeOffered,
  saveKeyRing,
  shredVaultKeys,
  updateSecuritySettings,
  type StoredKeyRing,
  type StoredSlot,
} from '../src/repos/vault-keys'

let db: LearningHubDB
const T0 = '2026-12-01T10:00:00.000Z'

function slot(vaultId: string, method: 'passphrase' | 'recovery', wrapped = 'AAAA'): StoredSlot {
  return {
    v: 1,
    method,
    kdf: 'PBKDF2-SHA256',
    iterations: 210_000,
    cipher: 'AES-256-GCM',
    salt: 'c2FsdA==',
    iv: 'aXY=',
    wrapped,
    vaultId,
    createdAt: T0,
  }
}
const ring = (v: string, w = 'AAAA'): StoredKeyRing => ({
  passphrase: slot(v, 'passphrase', w),
  recovery: slot(v, 'recovery', w),
})

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-vault-keys-')), 'vault.db') })
})

describe('migrations 313-315', () => {
  it('are registered once, in order, inside the lane block', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    for (const m of [
      vaultKeyRecordsMigration,
      vaultSecuritySettingsMigration,
      vaultShredLogMigration,
    ]) {
      expect(m.id).toBeGreaterThanOrEqual(313)
      expect(m.id).toBeLessThanOrEqual(318)
      expect(MIGRATIONS.filter((x) => x.id === m.id)).toHaveLength(1)
    }
    expect([313, 314, 315]).toEqual([
      vaultKeyRecordsMigration.id,
      vaultSecuritySettingsMigration.id,
      vaultShredLogMigration.id,
    ])
  })

  it('are device-local', () => {
    for (const t of ['vault_key_records', 'vault_security_settings', 'vault_shred_log']) {
      expect(DEVICE_LOCAL_TABLES.has(t)).toBe(true)
    }
  })
})

describe('key ring store', () => {
  it('saves and loads both slots, and replaces them in place', () => {
    saveKeyRing(ring('v-a'), { db })
    expect(loadKeyRing('v-a', { db })?.passphrase.wrapped).toBe('AAAA')
    saveKeyRing(ring('v-a', 'BBBB'), { db })
    const again = loadKeyRing('v-a', { db })
    expect(again?.recovery.wrapped).toBe('BBBB')
    expect(listVaultIds({ db })).toEqual(['v-a'])
    expect(isVaultSetUp('v-a', { db })).toBe(true)
  })

  it('reads a vault with no rows as not set up', () => {
    expect(loadKeyRing('missing', { db })).toBeNull()
    expect(isVaultSetUp('missing', { db })).toBe(false)
  })

  it('refuses a ring whose slots disagree', () => {
    expect(() =>
      saveKeyRing({ passphrase: slot('x', 'passphrase'), recovery: slot('y', 'recovery') }, { db }),
    ).toThrow()
    expect(() =>
      saveKeyRing({ passphrase: slot('x', 'recovery'), recovery: slot('x', 'passphrase') }, { db }),
    ).toThrow()
  })

  it('keeps vaults apart and shreds only the named one', () => {
    saveKeyRing(ring('v-b'), { db })
    expect(shredVaultKeys('v-b', { db })).toBe(2)
    expect(loadKeyRing('v-b', { db })).toBeNull()
    expect(loadKeyRing('v-a', { db })).not.toBeNull()
  })

  it('reads a ring with an unknown cipher as not set up', () => {
    saveKeyRing(ring('v-c'), { db })
    db.$client
      .prepare(
        `UPDATE vault_key_records SET cipher = 'ROT13' WHERE vault_id = 'v-c' AND method = 'recovery'`,
      )
      .run()
    expect(loadKeyRing('v-c', { db })).toBeNull()
  })
})

describe('security settings and shred log', () => {
  it('creates the singleton with defaults and patches it', () => {
    const s = getSecuritySettings(T0, { db })
    expect(s).toMatchObject({ id: 1, atRest: 'off', atRestJobState: 'idle', recoveryConfirmed: 0 })
    updateSecuritySettings({ atRest: 'on', atRestJobCursor: 5 }, T0, { db })
    expect(getSecuritySettings(T0, { db })).toMatchObject({ atRest: 'on', atRestJobCursor: 5 })
    confirmRecovery(T0, { db })
    recordUpgradeOffered('1.2.0', T0, { db })
    expect(getSecuritySettings(T0, { db })).toMatchObject({
      recoveryConfirmed: 1,
      upgradeOfferedVersion: '1.2.0',
    })
  })

  it('refuses an at-rest value outside off or on', () => {
    expect(() => updateSecuritySettings({ atRest: 'maybe' }, T0, { db })).toThrow()
  })

  it('appends shred log rows in order', () => {
    appendShredLog({ scope: 'vault_reset', at: T0, result: 'done' }, { db })
    appendShredLog(
      { scope: 'device_wipe', at: T0, result: 'failed', failedStep: 'wrapped passphrase' },
      { db },
    )
    const rows = listShredLog({ db })
    expect(rows.map((r) => r.scope)).toEqual(['vault_reset', 'device_wipe'])
    expect(rows[1]!.failedStep).toBe('wrapped passphrase')
  })
})
