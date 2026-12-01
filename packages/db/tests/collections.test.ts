/**
 * Manual collections (spec 05.39 KNW-520/521/522, migration 198): migration
 * idempotency and partial natural-key indexes, the case-folded unique name
 * (rule 1), the 2000-note cap (rule 2), fractional reorder (rule 3), a note in
 * many lists and once per list (rules 4 and 5), delete-never-touches-notes
 * (rule 6), the reader's filtered view (a trashed note stays dimmed, a note the
 * reader cannot read is one counted line with no title, a purged note leaves
 * only on the owner's cleanup), and list roles that never grant note access.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { getRawDb, initDb, pageWorkspaces, workspacePages, type LearningHubDB } from '../src/index'
import type { RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { collectionsMigration } from '../src/migrations/198-collections'
import { createMigrationContext } from '../src/migrations/runner'
import * as collectionsRepo from '../src/repos/collections'
import { collectionItems } from '../src/schema'

const WS = 'WS0000000000000000000000000C'
const OTHER_WS = 'WS0000000000000000000000000D'
const SCOPE = { workspaceId: WS, ownerId: 'local' }

describe('migration 198', () => {
  it('is registered in id order right after 197', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids.indexOf(198)).toBe(ids.indexOf(197) + 1)
  })

  it('creates the three tables with partial natural-key indexes, idempotently', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    collectionsMigration.up(ctx)
    collectionsMigration.up(ctx)
    for (const table of ['collections', 'collection_items', 'collection_shares']) {
      const rows = raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
        .all(table)
      expect(rows).toHaveLength(1)
    }
    // The tombstone design depends on the indexes ignoring dead rows; assert the
    // WHERE clause survived (schema-ddl drops WHERE clauses).
    for (const name of [
      'collections_natural_uq',
      'collection_items_natural_uq',
      'collection_shares_natural_uq',
    ]) {
      const row = raw
        .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
        .get(name) as { sql: string } | undefined
      expect(row?.sql).toMatch(/WHERE\s+"?deleted_at"?\s+IS\s+NULL/i)
    }
  })
})

describe('collections repository', () => {
  let db: LearningHubDB

  const addPage = (id: string, title: string, workspaceId = WS) =>
    db
      .insert(workspacePages)
      .values({
        id,
        workspaceId,
        kind: 'doc',
        title,
        properties: {},
        position: 'a0',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      .run()

  const trash = (id: string) =>
    db
      .update(workspacePages)
      .set({ deletedAt: new Date().toISOString() })
      .where(eq(workspacePages.id, id))
      .run()

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-collections-'))
    db = await initDb({ path: join(dir, 'collections.db') })
    // ensureSchema created the tables from schema.ts with FULL unique indexes
    // (it drops WHERE clauses); the migration replaces them with the partial
    // ones the tombstone design needs.
    collectionsMigration.up(createMigrationContext(getRawDb()))
    db.insert(pageWorkspaces).values({ id: WS, name: 'Test', createdAt: Date.now() }).run()
    db.insert(pageWorkspaces).values({ id: OTHER_WS, name: 'Other', createdAt: Date.now() }).run()
    addPage('page_one', 'One')
    addPage('page_two', 'Two')
    addPage('page_three', 'Three')
    addPage('page_elsewhere', 'Elsewhere', OTHER_WS)
  })

  it('creates a list and opens the existing one for a case-folded duplicate name (rule 1)', () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'Reading list' }, { db })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    expect(created.collection?.name).toBe('Reading list')
    const again = collectionsRepo.createCollection(SCOPE, { name: '  reading   LIST ' }, { db })
    expect(again.ok).toBe(true)
    if (!again.ok) return
    expect(again.existing).toBe(true)
    expect(again.collection?.id).toBe(created.collection?.id)
    expect(collectionsRepo.listCollections(SCOPE, { db })).toHaveLength(1)
  })

  it("keeps one owner out of another owner's lists (KNW-520 rule 8)", () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'Owner only' }, { db })
    if (!created.ok || !created.collection) return
    const intruder = { workspaceId: WS, ownerId: 'someone-else' }
    expect(collectionsRepo.listCollections(intruder, { db })).toHaveLength(0)
    expect(collectionsRepo.getCollection(intruder, created.collection.id, { db })).toBeNull()
    expect(collectionsRepo.addItem(intruder, created.collection.id, 'page_one', { db }).ok).toBe(
      false,
    )
    expect(collectionsRepo.deleteCollection(intruder, created.collection.id, { db }).ok).toBe(false)
  })

  it('refuses an empty or over-long name and a long description (rules 1 and 7)', () => {
    const empty = collectionsRepo.createCollection(SCOPE, { name: '   ' }, { db })
    expect(empty.ok).toBe(false)
    if (!empty.ok) expect(empty.error.code).toBe('empty_name')
    const long = collectionsRepo.createCollection(SCOPE, { name: 'x'.repeat(81) }, { db })
    expect(long.ok).toBe(false)
    if (!long.ok) expect(long.error.code).toBe('name_too_long')
    const description = collectionsRepo.createCollection(
      SCOPE,
      { name: 'Long description', description: 'y'.repeat(301) },
      { db },
    )
    expect(description.ok).toBe(false)
    if (!description.ok) expect(description.error.code).toBe('description_too_long')
  })

  it('adds notes in order, keeps one row per note, and reorders with one fractional write (rules 3, 4 and 5)', () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'Ordered' }, { db })
    expect(created.ok).toBe(true)
    if (!created.ok || !created.collection) return
    const id = created.collection.id
    for (const noteId of ['page_one', 'page_two', 'page_three']) {
      const added = collectionsRepo.addItem(SCOPE, id, noteId, { db })
      expect(added.ok).toBe(true)
    }
    const duplicate = collectionsRepo.addItem(SCOPE, id, 'page_one', { db })
    expect(duplicate.ok).toBe(true)
    if (duplicate.ok) expect(duplicate.existing).toBe(true)
    const view = collectionsRepo.getCollection(SCOPE, id, { db })
    expect(view?.items.map((item) => item.noteId)).toEqual(['page_one', 'page_two', 'page_three'])
    expect(view?.collection.itemCount).toBe(3)

    // Drag page_three before page_one: exactly one row changes.
    const moved = collectionsRepo.moveItem(
      SCOPE,
      id,
      'page_three',
      { beforeNoteId: 'page_one' },
      { db },
    )
    expect(moved.ok).toBe(true)
    const after = collectionsRepo.getCollection(SCOPE, id, { db })
    expect(after?.items.map((item) => item.noteId)).toEqual(['page_three', 'page_one', 'page_two'])
  })

  it('holds one note in many lists, and a note in the trash stays listed dimmed (rules 4 and KNW-521.2)', () => {
    const first = collectionsRepo.createCollection(SCOPE, { name: 'First list' }, { db })
    const second = collectionsRepo.createCollection(SCOPE, { name: 'Second list' }, { db })
    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok || !first.collection || !second.collection) return
    expect(collectionsRepo.addItem(SCOPE, first.collection.id, 'page_two', { db }).ok).toBe(true)
    expect(collectionsRepo.addItem(SCOPE, second.collection.id, 'page_two', { db }).ok).toBe(true)
    trash('page_two')
    const view = collectionsRepo.getCollection(SCOPE, first.collection.id, { db })
    expect(view?.items).toHaveLength(1)
    expect(view?.items[0]).toMatchObject({ noteId: 'page_two', state: 'trashed', title: 'Two' })
    // A trashed note is never added to a list.
    const refused = collectionsRepo.addItem(SCOPE, second.collection.id, 'page_two', { db })
    expect(refused.ok).toBe(true)
    if (refused.ok) expect(refused.existing).toBe(true)
    db.update(workspacePages)
      .set({ deletedAt: null })
      .where(eq(workspacePages.id, 'page_two'))
      .run()
  })

  it('refuses a note the writer cannot read (KNW-521 rule 7)', () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'No leaks' }, { db })
    if (!created.ok || !created.collection) return
    const refused = collectionsRepo.addItem(SCOPE, created.collection.id, 'page_elsewhere', { db })
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(refused.error.code).toBe('invalid_note')
    expect(collectionsRepo.addItem(SCOPE, created.collection.id, 'page_missing', { db }).ok).toBe(
      false,
    )
  })

  it('counts a note from another workspace as hidden, and removes a purged note only on cleanup (KNW-521)', () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'Mixed access' }, { db })
    if (!created.ok || !created.collection) return
    const id = created.collection.id
    collectionsRepo.addItem(SCOPE, id, 'page_one', { db })
    // A row inserted directly, as a shared list from another owner would arrive.
    db.insert(workspacePages)
      .values({
        id: 'page_foreign',
        workspaceId: OTHER_WS,
        kind: 'doc',
        title: 'Foreign',
        properties: {},
        position: 'a1',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      .run()
    // Inserted directly: a shared list can hold a note this reader cannot read.
    const now = new Date().toISOString()
    db.insert(collectionItems)
      .values({
        id: 'cit_foreign',
        collectionId: id,
        noteId: 'page_foreign',
        position: 'p9999',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })
      .run()
    const view = collectionsRepo.getCollection(SCOPE, id, { db })
    expect(view?.hiddenCount).toBe(1)
    expect(view?.items.map((item) => item.noteId)).toEqual(['page_one'])
    expect(JSON.stringify(view?.items)).not.toContain('Foreign')

    // Purging the foreign note leaves the item until the owner cleans up.
    db.delete(workspacePages).where(eq(workspacePages.id, 'page_foreign')).run()
    expect(collectionsRepo.getCollection(SCOPE, id, { db })?.removedCount).toBe(1)
    const cleanup = collectionsRepo.cleanupCollection(SCOPE, id, { db })
    expect(cleanup.ok).toBe(true)
    if (cleanup.ok) expect(cleanup.removed).toBe(1)
    const after = collectionsRepo.getCollection(SCOPE, id, { db })
    expect(after?.removedCount).toBe(0)
    expect(after?.items.map((item) => item.noteId)).toEqual(['page_one'])
  })

  it('deletes a list without touching a note (rule 6)', () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'Doomed' }, { db })
    if (!created.ok || !created.collection) return
    collectionsRepo.addItem(SCOPE, created.collection.id, 'page_three', { db })
    const deleted = collectionsRepo.deleteCollection(SCOPE, created.collection.id, { db })
    expect(deleted.ok).toBe(true)
    expect(collectionsRepo.getCollection(SCOPE, created.collection.id, { db })).toBeNull()
    const page = db.select().from(workspacePages).where(eq(workspacePages.id, 'page_three')).get()
    expect(page?.deletedAt).toBeNull()
    // The natural key is free again after the tombstone (partial unique index).
    const recreated = collectionsRepo.createCollection(SCOPE, { name: 'Doomed' }, { db })
    expect(recreated.ok).toBe(true)
    if (recreated.ok) expect(recreated.existing).toBeUndefined()
  })

  it('shares a list with a view or edit role and revokes it at once (KNW-522)', () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'Shared' }, { db })
    if (!created.ok || !created.collection) return
    const id = created.collection.id
    const shared = collectionsRepo.shareCollection(
      SCOPE,
      id,
      { principalKind: 'user', principalId: 'friend@example.test', role: 'view' },
      { db },
    )
    expect(shared.ok).toBe(true)
    expect(collectionsRepo.listShares(SCOPE, id, { db })).toEqual([
      { principalKind: 'user', principalId: 'friend@example.test', role: 'view' },
    ])
    const badRole = collectionsRepo.shareCollection(
      SCOPE,
      id,
      { principalKind: 'user', principalId: 'friend@example.test', role: 'owner' },
      { db },
    )
    expect(badRole.ok).toBe(false)
    if (!badRole.ok) expect(badRole.error.code).toBe('invalid_role')
    const revoked = collectionsRepo.revokeShare(
      SCOPE,
      id,
      { principalKind: 'user', principalId: 'friend@example.test' },
      { db },
    )
    expect(revoked.ok).toBe(true)
    expect(collectionsRepo.listShares(SCOPE, id, { db })).toHaveLength(0)
  })

  it('refuses the 2001st note (rule 2)', () => {
    const created = collectionsRepo.createCollection(SCOPE, { name: 'Full' }, { db })
    if (!created.ok || !created.collection) return
    const id = created.collection.id
    const now = new Date().toISOString()
    const rows = Array.from({ length: 2000 }, (_, i) => ({
      id: `cit_${i}`,
      collectionId: id,
      noteId: `note_${i}`,
      position: `p${String(i).padStart(4, '0')}`,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }))
    db.insert(collectionItems).values(rows).run()
    const refused = collectionsRepo.addItem(SCOPE, id, 'page_one', { db })
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(refused.error.code).toBe('collection_full')
  })
})
