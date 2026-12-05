/**
 * Migration 229 and the saved_searches repository (spec 17.22, QRY-001).
 *
 * The migration is NOT registered in migrations/index.ts yet: the integrator owns that file and
 * registers 229 when this PR lands. These tests therefore apply the migration to the fresh test
 * database themselves, which also proves the migration is idempotent and matches schema.ts.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { savedSearchesMigration } from '../src/migrations/229-saved-searches'
import { getRawDb, initDb, setDb, savedSearchesRepo, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const now = new Date('2026-12-01T09:00:00Z')

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'svs-')), 'db.sqlite') })
  setDb(db)
  // Stand-in for the integrator's registration, run twice to prove idempotence.
  savedSearchesMigration.up(createMigrationContext(getRawDb()))
  savedSearchesMigration.up(createMigrationContext(getRawDb()))
})

describe('migration 229', () => {
  it('creates the table with the unique name-key index, idempotently', () => {
    const tables = getRawDb()
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'saved_searches'")
      .all()
    expect(tables).toHaveLength(1)
    const indexes = getRawDb()
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'saved_searches_name_key_uq'",
      )
      .all()
    expect(indexes).toHaveLength(1)
  })
})

describe('addSavedSearch', () => {
  it('stores name and query and lists oldest first', () => {
    expect(
      savedSearchesRepo.addSavedSearch({ name: 'Biology', query: 'tag:biology' }, { db, now }),
    ).toMatchObject({ ok: true })
    savedSearchesRepo.addSavedSearch({ name: 'Reading', query: 'neural' }, { db, now })
    expect(savedSearchesRepo.listSavedSearches({ db }).map((s) => s.name)).toEqual([
      'Biology',
      'Reading',
    ])
  })

  it('applies the core rules: cleaning, length caps, duplicates ignoring case', () => {
    const add = (name: string, query: string) =>
      savedSearchesRepo.addSavedSearch({ name, query }, { db, now })
    expect(add('  my   search ', ' a   b ')).toMatchObject({
      ok: true,
      search: { name: 'my search', query: 'a b' },
    })
    expect(add('MY SEARCH', 'x')).toEqual({ ok: false, error: 'duplicate-name' })
    expect(add('   ', 'x')).toEqual({ ok: false, error: 'empty-name' })
    expect(add('n', '   ')).toEqual({ ok: false, error: 'empty-query' })
    expect(add('a'.repeat(61), 'x')).toEqual({ ok: false, error: 'name-too-long' })
    expect(add('n2', 'q'.repeat(201))).toEqual({ ok: false, error: 'query-too-long' })
    expect(savedSearchesRepo.listSavedSearches({ db })).toHaveLength(1)
  })

  it('two saves with the same name in different case stay one row (the merge key holds)', () => {
    savedSearchesRepo.addSavedSearch({ name: 'Bio', query: 'a' }, { db, now })
    const second = savedSearchesRepo.addSavedSearch({ name: 'bio', query: 'b' }, { db, now })
    expect(second).toEqual({ ok: false, error: 'duplicate-name' })
    expect(savedSearchesRepo.listSavedSearches({ db })).toHaveLength(1)
  })
})

describe('updateSavedSearch', () => {
  it('renames, keeps createdAt, and rejects a clashing name', () => {
    savedSearchesRepo.addSavedSearch({ name: 'Bio', query: 'a' }, { db, now })
    savedSearchesRepo.addSavedSearch({ name: 'Reading', query: 'b' }, { db, now })
    const renamed = savedSearchesRepo.updateSavedSearch('bio', { name: 'Biology' }, { db, now })
    expect(renamed).toMatchObject({ ok: true, search: { name: 'Biology', query: 'a' } })
    expect(renamed.ok && renamed.search.createdAt).toBe(now.toISOString())
    const clash = savedSearchesRepo.updateSavedSearch('Biology', { name: 'reading' }, { db, now })
    expect(clash).toEqual({ ok: false, error: 'duplicate-name' })
    const missing = savedSearchesRepo.updateSavedSearch('nope', { name: 'x' }, { db, now })
    expect(missing).toEqual({ ok: false, error: 'not-found' })
  })

  it('updates the stored query through the same validation as a save', () => {
    savedSearchesRepo.addSavedSearch({ name: 'Bio', query: 'a' }, { db, now })
    const updated = savedSearchesRepo.updateSavedSearch(
      'Bio',
      { query: '  tag:bio  ' },
      { db, now },
    )
    expect(updated).toMatchObject({ ok: true, search: { query: 'tag:bio' } })
    const bad = savedSearchesRepo.updateSavedSearch('Bio', { query: '   ' }, { db, now })
    expect(bad).toEqual({ ok: false, error: 'empty-query' })
  })
})

describe('removeSavedSearch', () => {
  it('deletes by name in any case and reports whether a row was there', () => {
    savedSearchesRepo.addSavedSearch({ name: 'Bio', query: 'a' }, { db, now })
    expect(savedSearchesRepo.removeSavedSearch('BIO', { db })).toBe(true)
    expect(savedSearchesRepo.removeSavedSearch('BIO', { db })).toBe(false)
    expect(savedSearchesRepo.listSavedSearches({ db })).toEqual([])
  })

  it('the live name-key index is partial (a full index would block tombstoned names)', () => {
    // ensureSchema regenerates index DDL from the drizzle schema and drops WHERE clauses, so this
    // guards the one property the tombstone design depends on: the index must ignore dead rows.
    const row = getRawDb()
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'index' AND name = 'saved_searches_name_key_uq'",
      )
      .get() as { sql: string } | undefined
    expect(row?.sql).toMatch(/WHERE\s+"?deleted_at"?\s+IS\s+NULL/i)
  })

  it('deletes as a tombstone the sync engine can carry, and the name can be saved again', () => {
    // The merge ruling for this table: synced with updated_at + deleted_at, never SKIP-listed, so
    // a delete must leave a row behind for the sync engine to propagate.
    savedSearchesRepo.addSavedSearch({ name: 'Bio', query: 'a' }, { db, now })
    expect(savedSearchesRepo.removeSavedSearch('bio', { db })).toBe(true)
    const tombstones = getRawDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM saved_searches WHERE name_key = 'bio' AND deleted_at IS NOT NULL",
      )
      .get() as { n: number }
    expect(tombstones.n).toBe(1)
    // The partial unique index freed the name: a fresh save with it succeeds.
    const again = savedSearchesRepo.addSavedSearch({ name: 'BIO', query: 'b' }, { db, now })
    expect(again.ok).toBe(true)
    expect(savedSearchesRepo.listSavedSearches({ db })).toHaveLength(1)
    // Renaming targets only the live row, not the tombstone sharing its former key.
    expect(savedSearchesRepo.updateSavedSearch('bio', { query: 'c' }, { db, now }).ok).toBe(true)
  })
})
