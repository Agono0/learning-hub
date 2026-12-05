/** Migration 241 and the paired_devices repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, pairedDevicesRepo as repo, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const t0 = new Date('2026-12-01T10:00:00Z')
const t1 = new Date('2026-12-01T11:00:00Z')
const t2 = new Date('2026-12-01T12:00:00Z')

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pd-')), 'db.sqlite') })
  setDb(db)
})

const phone = {
  deviceId: 'device-phone-0001',
  name: 'Phone',
  platform: 'android',
  appVersion: '1.4.0',
  fingerprint: 'fp-aaaaaaaaaaaaaaaa',
}

describe('241 paired devices', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 241)).toHaveLength(1)
  })

  it('stores a pairing and lists it', () => {
    const saved = repo.savePairedDevice(phone, { db, now: t0 })
    expect(saved.ok && saved.created).toBe(true)
    const rows = repo.listPairedDevices({ db })
    expect(rows).toHaveLength(1)
    expect(rows[0]?.pairedAt).toBe(t0.toISOString())
  })

  it('is idempotent for the same device and key, and keeps the first paired time', () => {
    repo.savePairedDevice(phone, { db, now: t0 })
    const again = repo.savePairedDevice({ ...phone, name: 'Phone 2' }, { db, now: t1 })
    expect(again.ok && !again.created).toBe(true)
    const row = repo.getPairedDevice(phone.deviceId, { db })
    expect(row?.name).toBe('Phone 2')
    expect(row?.pairedAt).toBe(t0.toISOString())
    expect(row?.lastSeenAt).toBe(t1.toISOString())
  })

  it('refuses a changed key on a live pairing', () => {
    repo.savePairedDevice(phone, { db, now: t0 })
    const result = repo.savePairedDevice({ ...phone, fingerprint: 'fp-bbbbbbbbbbbbbbbb' }, { db })
    expect(result.ok).toBe(false)
    expect(repo.getPairedDevice(phone.deviceId, { db })?.fingerprint).toBe(phone.fingerprint)
  })

  it('revokes, hides, and lets an explicit re-pair store the new key', () => {
    repo.savePairedDevice(phone, { db, now: t0 })
    expect(repo.revokePairedDevice(phone.deviceId, { db, now: t1 })).toBe(true)
    expect(repo.revokePairedDevice(phone.deviceId, { db })).toBe(false)
    expect(repo.revokePairedDevice('device-unknown-9', { db })).toBe(false)
    expect(repo.listPairedDevices({ db })).toHaveLength(0)
    expect(repo.listPairedDevices({ db, includeRevoked: true })).toHaveLength(1)
    expect(repo.touchPairedDevice(phone.deviceId, { db })).toBe(false)

    const repaired = repo.savePairedDevice(
      { ...phone, fingerprint: 'fp-bbbbbbbbbbbbbbbb' },
      { db, now: t2 },
    )
    expect(repaired.ok && repaired.created).toBe(true)
    const row = repo.getPairedDevice(phone.deviceId, { db })
    expect(row?.revokedAt).toBeNull()
    expect(row?.fingerprint).toBe('fp-bbbbbbbbbbbbbbbb')
    expect(row?.pairedAt).toBe(t2.toISOString())
  })

  it('touches only a live pairing', () => {
    repo.savePairedDevice(phone, { db, now: t0 })
    expect(repo.touchPairedDevice(phone.deviceId, { db, now: t1 })).toBe(true)
    expect(repo.getPairedDevice(phone.deviceId, { db })?.lastSeenAt).toBe(t1.toISOString())
    expect(repo.touchPairedDevice('device-unknown-9', { db })).toBe(false)
  })
})
