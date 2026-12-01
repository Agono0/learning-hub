/**
 * Discovered peers and this device's peer identity (migrations 421 and 422; spec 26 DISC-001,
 * DISC-003, DISC-005, DISC-008): the two tables and their repositories.
 *
 * The device-local exclusion from sync, cloud sync and backups lives in the shared skip/strip
 * lists, which the integration lead owns; this suite covers the tables and the repos.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { discoveredPeersMigration } from '../src/migrations/421-discovered-peers'
import { peerIdentityMigration } from '../src/migrations/422-peer-identity'
import { createMigrationContext } from '../src/migrations/runner'
import { initDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { discoveredPeersRepo, peerIdentityRepo } from '../src/repos'

const SERVICE = '_learninghub-sync._tcp'
const T0 = 1_800_000_000_000
const T1 = T0 + 30_000
const T2 = T0 + 120_000

describe('migrations 421 and 422', () => {
  it('are registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 421)).toHaveLength(1)
    expect(MIGRATIONS.filter((m) => m.id === 422)).toHaveLength(1)
    expect(discoveredPeersMigration.name).toBe('discovered-peers')
    expect(peerIdentityMigration.name).toBe('peer-identity')
  })

  it('create their tables and can run twice without failing', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    discoveredPeersMigration.up(ctx)
    discoveredPeersMigration.up(ctx)
    peerIdentityMigration.up(ctx)
    peerIdentityMigration.up(ctx)
    expect(ctx.hasTable('discovered_peers')).toBe(true)
    expect(ctx.hasTable('peer_identity')).toBe(true)
    for (const column of [
      'instance_name',
      'service_type',
      'transport',
      'host',
      'port',
      'txt',
      'first_seen',
      'last_seen',
      'state',
    ]) {
      expect(ctx.hasColumn('discovered_peers', column)).toBe(true)
    }
    for (const column of ['device_id', 'display_name', 'name_conflict_suffix', 'updated_at']) {
      expect(ctx.hasColumn('peer_identity', column)).toBe(true)
    }
  })

  it('match what a fresh database gets from schema.ts', async () => {
    const db = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-dp-schema-')), 'db.sqlite'),
    })
    const peers = db.$client.prepare('PRAGMA table_info("discovered_peers")').all() as {
      name: string
    }[]
    const identity = db.$client.prepare('PRAGMA table_info("peer_identity")').all() as {
      name: string
    }[]
    expect(peers.map((c) => c.name)).toContain('last_seen')
    expect(identity.map((c) => c.name)).toContain('name_conflict_suffix')
  })
})

describe('discovered peers repo', () => {
  let db: LearningHubDB

  beforeEach(async () => {
    db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-dp-')), 'db.sqlite') })
  })

  it('records a peer seen on the LAN and lists it', () => {
    const row = discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: SERVICE, host: 'ag-laptop.local', port: 5353 },
      { db, now: new Date(T0) },
    )
    expect(row.state).toBe('found')
    expect(row.transport).toBe('lan')
    expect(row.txt).toBe('{}')
    expect(row.firstSeen).toBe(T0)
    expect(row.lastSeen).toBe(T0)
    const rows = discoveredPeersRepo.listDiscoveredPeers({ db })
    expect(rows).toHaveLength(1)
    expect(rows[0]?.instanceName).toBe('Ag-Laptop')
  })

  it('keeps the first-seen time and moves last-seen when the same peer is seen again', () => {
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: SERVICE },
      { db, now: new Date(T0) },
    )
    const again = discoveredPeersRepo.upsertDiscoveredPeer(
      {
        instanceName: 'Ag-Laptop',
        serviceType: SERVICE,
        host: 'ag-laptop.local',
        port: 5354,
        txt: '{"v":"1","caps":"lan"}',
        state: 'resolved',
      },
      { db, now: new Date(T1) },
    )
    expect(discoveredPeersRepo.listDiscoveredPeers({ db })).toHaveLength(1)
    expect(again.firstSeen).toBe(T0)
    expect(again.lastSeen).toBe(T1)
    expect(again.state).toBe('resolved')
    expect(again.port).toBe(5354)
    expect(again.txt).toBe('{"v":"1","caps":"lan"}')
  })

  it('does not move last-seen on a call that reports no new sighting', () => {
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: SERVICE },
      { db, now: new Date(T0) },
    )
    const touched = discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: SERVICE, lastSeen: T0 },
      { db, now: new Date(T2) },
    )
    expect(touched.lastSeen).toBe(T0)
  })

  it('keeps peers with the same instance name on different service types apart', () => {
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: SERVICE },
      { db, now: new Date(T0) },
    )
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: '_learninghub-sync._udp', transport: 'ble' },
      { db, now: new Date(T0) },
    )
    expect(discoveredPeersRepo.listDiscoveredPeers({ db })).toHaveLength(2)
  })

  it('marks a peer lost without deleting it, and hides lost rows unless asked for', () => {
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: SERVICE, state: 'resolved' },
      { db, now: new Date(T0) },
    )
    const lost = discoveredPeersRepo.markPeerLost(SERVICE, 'Ag-Laptop', { db, now: new Date(T1) })
    expect(lost?.state).toBe('lost')
    expect(lost?.lastSeen).toBe(T0)
    expect(discoveredPeersRepo.listDiscoveredPeers({ db })).toHaveLength(0)
    expect(discoveredPeersRepo.listDiscoveredPeers({ db, includeLost: true })).toHaveLength(1)
  })

  it('ignores a lost mark for a peer it never saw', () => {
    expect(discoveredPeersRepo.markPeerLost(SERVICE, 'Nobody', { db })).toBeUndefined()
  })

  it('prunes only lost rows older than the cutoff', () => {
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Stale', serviceType: SERVICE },
      { db, now: new Date(T0) },
    )
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Fresh', serviceType: SERVICE },
      { db, now: new Date(T2) },
    )
    discoveredPeersRepo.markPeerLost(SERVICE, 'Stale', { db })
    discoveredPeersRepo.markPeerLost(SERVICE, 'Fresh', { db })
    expect(discoveredPeersRepo.pruneLostPeers(T1, { db })).toBe(1)
    const left = discoveredPeersRepo.listDiscoveredPeers({ db, includeLost: true })
    expect(left.map((row) => row.instanceName)).toEqual(['Fresh'])
  })

  it('forgets every peer when discovery stops', () => {
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Laptop', serviceType: SERVICE },
      { db, now: new Date(T0) },
    )
    discoveredPeersRepo.upsertDiscoveredPeer(
      { instanceName: 'Ag-Phone', serviceType: SERVICE },
      { db, now: new Date(T0) },
    )
    expect(discoveredPeersRepo.clearDiscoveredPeers({ db })).toBe(2)
    expect(discoveredPeersRepo.listDiscoveredPeers({ db, includeLost: true })).toHaveLength(0)
  })
})

describe('peer identity repo', () => {
  let db: LearningHubDB
  const identity = { deviceId: 'a1b2c3d4e5f60718', displayName: 'Ag-Laptop' }

  beforeEach(async () => {
    db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-pi-')), 'db.sqlite') })
  })

  it('stores the identity once and reports when it created it', () => {
    const first = peerIdentityRepo.ensurePeerIdentity(identity, { db, now: new Date(T0) })
    expect(first.created).toBe(true)
    expect(first.identity.deviceId).toBe(identity.deviceId)
    expect(first.identity.nameConflictSuffix).toBe(0)
    const again = peerIdentityRepo.ensurePeerIdentity(
      { deviceId: 'ffffffffffffffff', displayName: 'Someone else' },
      { db, now: new Date(T1) },
    )
    expect(again.created).toBe(false)
    expect(again.identity.displayName).toBe('Ag-Laptop')
    expect(again.identity.deviceId).toBe(identity.deviceId)
    expect(peerIdentityRepo.getPeerIdentity({ db })?.updatedAt).toBe(new Date(T0).toISOString())
  })

  it('renames the device and keeps the device id and the granted suffix', () => {
    peerIdentityRepo.ensurePeerIdentity(identity, { db, now: new Date(T0) })
    const renamed = peerIdentityRepo.renamePeerIdentity('Ag-Laptop (2)', 1, {
      db,
      now: new Date(T1),
    })
    expect(renamed.displayName).toBe('Ag-Laptop (2)')
    expect(renamed.nameConflictSuffix).toBe(1)
    expect(renamed.deviceId).toBe(identity.deviceId)
    expect(renamed.updatedAt).toBe(new Date(T1).toISOString())
  })

  it('refuses to rename before an identity exists', () => {
    expect(() => peerIdentityRepo.renamePeerIdentity('Ag-Laptop', 0, { db })).toThrow()
  })

  it('clears the identity only on a full local reset', () => {
    peerIdentityRepo.ensurePeerIdentity(identity, { db })
    expect(peerIdentityRepo.clearPeerIdentity({ db })).toBe(1)
    expect(peerIdentityRepo.getPeerIdentity({ db })).toBeUndefined()
    expect(peerIdentityRepo.ensurePeerIdentity(identity, { db }).created).toBe(true)
  })
})
