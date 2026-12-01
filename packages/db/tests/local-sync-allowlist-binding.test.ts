/**
 * Spec 26 LSYN-034 over the real schema: the LAN allowlist is bound to this build's tables, so a
 * crafted chunk naming a device-local table is refused before the merge engine sees it, and a
 * genuine backup from another device still goes through.
 */
import { describe, expect, it, vi } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { applyRemoteChangeSet } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, createQuote, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'
import { createLocalSyncTableAllowlist, createMergeBackupExecutor } from '../src/local-sync-merge'

type Device = { sqlite: Database.Database; raw: RawSqliteHandle; db: LearningHubDB }

function device(): Device {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  return { sqlite, raw, db }
}

const allowlist = createLocalSyncTableAllowlist()

describe('the LAN allowlist bound to the schema', () => {
  it('allows ordinary synced tables', () => {
    for (const table of ['quotes', 'decks', 'cards', 'revlog', 'market_items']) {
      expect(allowlist.allows(table), table).toBe(true)
    }
  })

  it('refuses every trust, identity and per-device table', () => {
    for (const table of [
      'trusted_peers',
      'paired_devices',
      'discovered_peers',
      'peer_identity',
      'online_identity',
      'vault_key_records',
      'api_keys',
      'sync_configs',
      'push_subscriptions',
      'published_page_tokens',
    ]) {
      expect(allowlist.allows(table), table).toBe(false)
    }
  })

  it('lets a table the merge engine skips ride along, and leaves it to the engine', () => {
    // backupAll emits an entry for every schema table; the skip list is the engine's business.
    expect(allowlist.allows('marketplace_listings')).toBe(true)
    expect(allowlist.allows('sync_tombstones')).toBe(true)
  })

  it('refuses a crafted chunk naming trusted_peers and writes nothing', async () => {
    const b = device()
    setDb(b.db)
    const log = vi.fn()
    const executor = createMergeBackupExecutor(b.raw)
    const spy = vi.spyOn(executor, 'merge')

    const result = await applyRemoteChangeSet(
      executor,
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        tables: { trusted_peers: [{ peer_id: 'p1' }] },
      },
      { tables: allowlist, log },
    )

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.stage).toBe('transfer')
    expect(result.message).toBe('local-sync: rejected tables: trusted_peers')
    expect(spy).not.toHaveBeenCalled()
    expect(log).toHaveBeenCalledTimes(1)
    const peers = b.sqlite.prepare('SELECT count(*) AS n FROM "trusted_peers"').get() as {
      n: number
    }
    expect(peers.n).toBe(0)
  })

  it('lets a genuine backup from another device through', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    createQuote({ text: 'From A', author: 'A', createdAt: '2026-12-01T21:00:00.000Z' })

    const result = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw), {
      tables: allowlist,
    })

    expect(result.ok).toBe(true)
    const quotes = b.sqlite.prepare('SELECT text FROM "quotes"').all() as { text: string }[]
    expect(quotes.map((row) => row.text)).toEqual(['From A'])
  })
})

describe('the session seam carries counts, never content (LSYN-020 forwarding audit)', () => {
  it('returns only the four summary counts, with no payload handed back', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    createQuote({ text: 'From A', author: 'A', createdAt: '2026-12-01T21:05:00.000Z' })
    const payload = backupAll(a.raw)

    const result = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), payload, {
      tables: allowlist,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(Object.keys(result.counts).sort()).toEqual([
      'cardsToReplay',
      'inserted',
      'tombstoned',
      'updated',
    ])
    for (const value of Object.values(result.counts)) expect(typeof value).toBe('number')
    // Nothing in the result refers back to what was received, so a device has nothing to relay.
    expect(JSON.stringify(result)).not.toContain('From A')
    expect(result.counts).not.toBe(payload)
  })
})
