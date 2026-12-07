/**
 * Who may unpublish a marketplace listing (#5751).
 *
 * `withdrawListing` used to refuse only `source !== 'own'`, which is a property of the listing and
 * not of the caller, so any member session could unpublish any listing the install had published.
 * The row now records the publishing workspace, and these tests hold that line: the publisher may
 * withdraw, another workspace may not, and a row that records no publisher is the install owner's.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { BUILTIN_DESIGNS, duplicateDesignSystem } from '@learning-hub/core/design-systems'
import { runMigrations } from '../src/migrations/runner'
import { marketplaceListingOwnerMigration } from '../src/migrations/752-marketplace-listing-owner'
import {
  MarketplaceStateError,
  initDb,
  listCatalog,
  marketplaceInstalls,
  marketplaceListings,
  publishListing,
  withdrawListing,
  type LearningHubDB,
  type RawSqliteHandle,
} from '../src/index'

let db: LearningHubDB

const mine = (id = 'dusk-theme', name = 'Dusk') =>
  duplicateDesignSystem(BUILTIN_DESIGNS[1], id, name)

beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lh-market-owner-'))
  db = await initDb({ path: join(dir, 'test.db') })
})
beforeEach(() => {
  db.delete(marketplaceInstalls).run()
  db.delete(marketplaceListings).run()
})

describe('withdrawListing scope', () => {
  it('records the publishing workspace and lets it withdraw', () => {
    publishListing({ doc: mine(), ownerWorkspaceId: 'ws-a' }, db)
    const row = db.select().from(marketplaceListings).get()
    expect(row?.ownerWorkspaceId).toBe('ws-a')

    expect(withdrawListing('dusk-theme', { workspaceId: 'ws-a' }, db)).toBe(true)
    expect(listCatalog(db).some((l) => l.id === 'dusk-theme')).toBe(false)
  })

  it('refuses a different workspace and leaves the listing in the catalog', () => {
    publishListing({ doc: mine(), ownerWorkspaceId: 'ws-a' }, db)

    let caught: unknown
    try {
      withdrawListing('dusk-theme', { workspaceId: 'ws-b' }, db)
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(MarketplaceStateError)
    expect((caught as MarketplaceStateError).status).toBe(403)
    expect(listCatalog(db).some((l) => l.id === 'dusk-theme')).toBe(true)
    expect(db.select().from(marketplaceListings).get()?.withdrawnAt).toBeNull()
  })

  it('refuses a caller with no workspace, even for its own listing id', () => {
    publishListing({ doc: mine(), ownerWorkspaceId: 'ws-a' }, db)
    expect(() => withdrawListing('dusk-theme', { workspaceId: null }, db)).toThrow(
      MarketplaceStateError,
    )
  })

  it('leaves a row that records no publisher to the install owner', () => {
    // No ownerWorkspaceId: the shape of every row written before #5751.
    publishListing({ doc: mine() }, db)
    expect(db.select().from(marketplaceListings).get()?.ownerWorkspaceId).toBeNull()

    expect(() => withdrawListing('dusk-theme', { workspaceId: 'ws-b' }, db)).toThrow(
      MarketplaceStateError,
    )
    expect(withdrawListing('dusk-theme', { workspaceId: 'ws-a', isInstallOwner: true }, db)).toBe(
      true,
    )
  })

  it('still refuses an imported listing to the install owner', () => {
    publishListing({ doc: mine(), source: 'imported', ownerWorkspaceId: 'ws-a' }, db)
    expect(() =>
      withdrawListing('dusk-theme', { workspaceId: 'ws-a', isInstallOwner: true }, db),
    ).toThrow(MarketplaceStateError)
  })
})

describe('752 marketplace-listing-owner', () => {
  const open = () => {
    const raw = new Database(':memory:') as unknown as RawSqliteHandle
    raw.exec(`CREATE TABLE marketplace_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT, listing_id TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
      major INTEGER NOT NULL DEFAULT 1, source TEXT NOT NULL DEFAULT 'own', doc TEXT NOT NULL,
      published_at TEXT NOT NULL, updated_at TEXT NOT NULL, withdrawn_at TEXT
    );`)
    raw
      .prepare(
        `INSERT INTO marketplace_listings (listing_id, doc, published_at, updated_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run('legacy', '{}', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')
    return raw
  }
  const columns = (raw: RawSqliteHandle) =>
    (raw.pragma('table_info("marketplace_listings")') as { name: string }[]).map((c) => c.name)

  it('adds the owner column and leaves the existing row unowned', () => {
    const raw = open()
    const report = runMigrations(raw, [marketplaceListingOwnerMigration])
    expect(report.applied.map((m) => m.id)).toEqual([752])
    expect(columns(raw)).toContain('owner_workspace_id')
    const row = raw
      .prepare('SELECT owner_workspace_id FROM marketplace_listings WHERE listing_id = ?')
      .get('legacy') as { owner_workspace_id: string | null }
    expect(row.owner_workspace_id).toBeNull()
  })

  it('is idempotent', () => {
    const raw = open()
    runMigrations(raw, [marketplaceListingOwnerMigration])
    const again = runMigrations(raw, [marketplaceListingOwnerMigration])
    expect(again.applied).toEqual([])
    expect(columns(raw).filter((c) => c === 'owner_workspace_id')).toHaveLength(1)
  })
})
