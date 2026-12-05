/**
 * Migration 612 and the major version path (spec 07 MKT-903 rule 3): a major update never applies on
 * its own, so the catalog has to be able to say that a version is major. `version` is a counter and
 * never carries that, which is why both tables get a `major` column of their own.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS, duplicateDesignSystem } from '@learning-hub/core/design-systems'
import { marketplaceMajorVersionMigration } from '../src/migrations/612-marketplace-major-version'
import { createMigrationContext } from '../src/migrations/runner'
import {
  MarketplaceStateError,
  designs,
  designVersions,
  getInstall,
  getListing,
  initDb,
  installListing,
  marketplaceInstalls,
  marketplaceListings,
  publishListing,
  updateInstall,
  type LearningHubDB,
  type RawSqliteHandle,
} from '../src/index'

const mine = (id = 'dusk-theme', name = 'Dusk') =>
  duplicateDesignSystem(BUILTIN_DESIGNS[1], id, name)
const tweak = (doc: ReturnType<typeof mine>, accent: string) => ({
  ...doc,
  seeds: { ...doc.seeds, light: { ...doc.seeds.light, accent } },
})

describe('migration 612', () => {
  it('adds the major column to both tables once and defaults existing rows to 1', () => {
    expect(marketplaceMajorVersionMigration.id).toBe(612)
    const raw = new Database(':memory:')
    raw.exec(
      'CREATE TABLE marketplace_listings (id INTEGER PRIMARY KEY, version INTEGER NOT NULL DEFAULT 1)',
    )
    raw.exec('CREATE TABLE marketplace_installs (id INTEGER PRIMARY KEY, version INTEGER NOT NULL)')
    raw.exec('INSERT INTO marketplace_listings (id, version) VALUES (1, 7)')
    raw.exec('INSERT INTO marketplace_installs (id, version) VALUES (1, 4)')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)

    expect(ctx.hasColumn('marketplace_listings', 'major')).toBe(false)
    marketplaceMajorVersionMigration.up(ctx)
    // Idempotent: a second run changes nothing and does not throw.
    marketplaceMajorVersionMigration.up(ctx)

    expect(ctx.hasColumn('marketplace_listings', 'major')).toBe(true)
    expect(ctx.hasColumn('marketplace_installs', 'major')).toBe(true)
    const listing = raw.prepare('SELECT major FROM marketplace_listings WHERE id = 1').get() as {
      major: number
    }
    const install = raw.prepare('SELECT major FROM marketplace_installs WHERE id = 1').get() as {
      major: number
    }
    expect(listing.major).toBe(1)
    expect(install.major).toBe(1)
  })

  it('skips a table that is not there instead of failing the run', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    marketplaceMajorVersionMigration.up(ctx)
    expect(ctx.hasColumn('marketplace_listings', 'major')).toBe(false)
  })
})

describe('the major on a listing and on an install', () => {
  let db: LearningHubDB

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-major-'))
    db = await initDb({ path: join(dir, 'test.db') })
  })
  beforeEach(() => {
    db.delete(designVersions).run()
    db.delete(marketplaceInstalls).run()
    db.delete(marketplaceListings).run()
    db.delete(designs).run()
  })

  it('publishes with the major the publisher set and reads it back', () => {
    const first = publishListing({ doc: mine(), major: 2 }, db)
    expect(first.listing.major).toBe(2)
    expect(getListing('dusk-theme', db)!.listing.major).toBe(2)
    // A publish that says nothing keeps the major already on the row.
    const changed = publishListing({ doc: tweak(mine(), '#8a3ffc') }, db)
    expect(changed.versionBumped).toBe(true)
    expect(changed.listing.major).toBe(2)
    const next = publishListing({ doc: tweak(mine(), '#0a7d4f'), major: 3 }, db)
    expect(next.listing.major).toBe(3)
  })

  it('defaults a listing published without a major to 1', () => {
    expect(publishListing({ doc: mine() }, db).listing.major).toBe(1)
  })

  it('refuses a major outside 1..999', () => {
    for (const major of [0, -1, 1000, 1.5, Number.NaN]) {
      expect(() => publishListing({ doc: mine(), major }, db)).toThrow(MarketplaceStateError)
    }
    expect(getListing('dusk-theme', db)).toBeNull()
    expect(publishListing({ doc: mine(), major: 1 }, db).listing.major).toBe(1)
    expect(publishListing({ doc: mine(), major: 999 }, db).listing.major).toBe(999)
  })

  it('records the installed major and moves it with an applied update', () => {
    publishListing({ doc: mine(), major: 1 }, db)
    installListing('dusk-theme', {}, db)
    expect(getInstall('dusk-theme', db)!.major).toBe(1)

    publishListing({ doc: tweak(mine(), '#8a3ffc'), major: 2 }, db)
    const applied = updateInstall('dusk-theme', {}, db)
    expect(applied.record.version).toBe(2)
    expect(applied.record.major).toBe(2)
    expect(getInstall('dusk-theme', db)!.major).toBe(2)
  })
})
