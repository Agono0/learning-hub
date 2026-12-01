/**
 * Trusted peers store (migration 219; spec 26-local-sync DISC-031/034/035): one row per paired
 * device, re-pairing replaces the key reference and keeps the local alias, a revoked pair keeps
 * its row but loses the key reference, and lookups go by stable device id.
 *
 * The device-local exclusion from sync, cloud sync and backups lives in the shared skip/strip
 * lists, which the integration lead owns; this suite covers the table and the repo.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { trustedPeersMigration } from '../src/migrations/219-trusted-peers'
import { peerSyncModeMigration } from '../src/migrations/423-peer-sync-mode'
import {
  getTrustedPeer,
  getTrustedPeerByDevice,
  isDeviceTrusted,
  listTrustedPeers,
  markPeerSynced,
  recordPairing,
  renameTrustedPeer,
  revokeTrustedPeer,
  setTrustedPeerSyncMode,
  trustedPeerSyncMode,
} from '../src/repos/trusted-peers'
import { initDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const T0 = 1_800_000_000_000

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-trusted-peers-')), 'peers.db') })
})

describe('migration 219', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(trustedPeersMigration.id).toBe(219)
    expect(trustedPeersMigration.name).toBe('trusted-peers')
    expect(MIGRATIONS.filter((m) => m.id === 219)).toHaveLength(1)
  })

  it('creates the table on a fresh database', () => {
    const row = recordPairing(
      {
        pairId: 'pair-mig',
        deviceId: 'device-mig',
        displayName: 'Phone',
        keyRef: 'k',
        pairedAt: T0,
      },
      { db },
    )
    expect(row.pairId).toBe('pair-mig')
  })
})

describe('trusted peers repo', () => {
  it('records a pair with no alias and the given key reference', () => {
    const row = recordPairing(
      {
        pairId: 'pair-1',
        deviceId: 'device-1',
        displayName: 'Kitchen laptop',
        keyRef: 'pair-1',
        pairedAt: T0,
      },
      { db },
    )
    expect(row.alias).toBeNull()
    expect(row.keyRef).toBe('pair-1')
    expect(row.revokedAt).toBeNull()
    expect(getTrustedPeer('pair-1', { db })?.deviceId).toBe('device-1')
    expect(isDeviceTrusted('device-1', { db })).toBe(true)
  })

  it('re-pairs the same device: new key, fresh paired_at, alias kept, revocation cleared', () => {
    recordPairing(
      {
        pairId: 'pair-2',
        deviceId: 'device-2',
        displayName: 'Studio Mac',
        keyRef: 'key-old',
        pairedAt: T0,
      },
      { db },
    )
    renameTrustedPeer('pair-2', 'Upstairs', { db })
    revokeTrustedPeer('pair-2', { at: T0 + 1000, db })
    expect(isDeviceTrusted('device-2', { db })).toBe(false)

    const repaired = recordPairing(
      {
        pairId: 'pair-2b',
        deviceId: 'device-2',
        displayName: 'Studio Mac',
        keyRef: 'key-new',
        pairedAt: T0 + 5000,
      },
      { db },
    )
    expect(repaired.pairId).toBe('pair-2b')
    expect(repaired.keyRef).toBe('key-new')
    expect(repaired.pairedAt).toBe(T0 + 5000)
    expect(repaired.alias).toBe('Upstairs')
    expect(repaired.revokedAt).toBeNull()
    expect(isDeviceTrusted('device-2', { db })).toBe(true)
    expect(getTrustedPeerByDevice('device-2', { db })?.pairId).toBe('pair-2b')
    // Re-pairing replaces the row rather than adding a second one for the device.
    expect(listTrustedPeers({ db }).filter((p) => p.deviceId === 'device-2')).toHaveLength(1)
  })

  it('renames locally and clears the alias when the name is emptied', () => {
    const renamed = renameTrustedPeer('pair-1', '  Living room iPad  ', { db })
    expect(renamed?.alias).toBe('Living room iPad')
    expect(renameTrustedPeer('pair-1', '   ', { db })?.alias).toBeNull()
    expect(renameTrustedPeer('pair-missing', 'x', { db })).toBeNull()
  })

  it('revokes by dropping the key reference and keeping the row', () => {
    const revoked = revokeTrustedPeer('pair-1', { at: T0 + 9000, db })
    expect(revoked?.revokedAt).toBe(T0 + 9000)
    expect(revoked?.keyRef).toBeNull()
    expect(isDeviceTrusted('device-1', { db })).toBe(false)
    expect(getTrustedPeer('pair-1', { db })?.deviceId).toBe('device-1')
    expect(revokeTrustedPeer('pair-missing', { db })).toBeNull()
  })

  it('stamps the last successful sync', () => {
    markPeerSynced('pair-2b', T0 + 12_000, { db })
    expect(getTrustedPeer('pair-2b', { db })?.lastSyncAt).toBe(T0 + 12_000)
  })

  it('leaves synced content untouched when a pair is revoked', () => {
    const before = (db.$client.prepare('SELECT count(*) AS n FROM "quotes"').get() as { n: number })
      .n
    const peer = recordPairing(
      {
        pairId: 'pair-content',
        deviceId: 'device-content',
        displayName: 'Study laptop',
        keyRef: 'vault://study-laptop',
        pairedAt: T0,
      },
      { db },
    )
    revokeTrustedPeer(peer.pairId, { at: T0 + 5000, db })
    const after = (db.$client.prepare('SELECT count(*) AS n FROM "quotes"').get() as { n: number })
      .n
    expect(after).toBe(before)
    expect(getTrustedPeer(peer.pairId, { db })?.revokedAt).toBe(T0 + 5000)
  })

  it('lists every peer, revoked ones included, by display name', () => {
    const names = listTrustedPeers({ db }).map((p) => p.displayName)
    expect(names).toContain('Kitchen laptop')
    expect(names).toContain('Studio Mac')
    expect([...names].sort()).toEqual(names)
  })
})

describe('per-peer sync mode (migration 423, LSYN-026)', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(peerSyncModeMigration.id).toBe(423)
    expect(MIGRATIONS.filter((m) => m.id === 423)).toHaveLength(1)
  })

  it('gives a new pair the manual mode', () => {
    const peer = recordPairing(
      {
        pairId: 'pair-mode',
        deviceId: 'device-mode',
        displayName: 'Hallway tablet',
        keyRef: 'vault://hallway',
        pairedAt: T0,
      },
      { db },
    )
    expect(peer.syncMode).toBe('manual')
    expect(trustedPeerSyncMode(peer)).toBe('manual')
  })

  it('stores a chosen mode and resolves an unknown one to manual', () => {
    expect(setTrustedPeerSyncMode('pair-mode', 'scheduled', { db })?.syncMode).toBe('scheduled')
    expect(getTrustedPeer('pair-mode', { db })?.syncMode).toBe('scheduled')
    // An unrecognised value can only ever mean manual: a corrupt row must not
    // start a session on its own (LSYN-026 rule 2).
    expect(setTrustedPeerSyncMode('pair-mode', 'whenever', { db })?.syncMode).toBe('manual')
  })

  it('resolves a corrupt stored value to manual on read', () => {
    db.$client
      .prepare(`UPDATE "trusted_peers" SET "sync_mode" = 'nonsense' WHERE "pair_id" = ?`)
      .run('pair-mode')
    const row = getTrustedPeer('pair-mode', { db })!
    expect(trustedPeerSyncMode(row)).toBe('manual')
  })
})
