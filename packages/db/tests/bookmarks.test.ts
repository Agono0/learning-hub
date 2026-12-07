/**
 * Bookmarks (spec 04.02 PGS-051, migration 197): migration idempotency and
 * partial natural-key indexes, fractional reorder across groups (rule 3),
 * broken-on-trash and revive-on-restore through the canonical
 * listStoredPages read (rules 2 and 6), keep-or-delete group flow (rule 5),
 * ref-kind verification (unknown kinds are refused, never stored), and
 * delete-and-recreate on both natural keys.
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
import { bookmarksMigration } from '../src/migrations/197-bookmarks'
import { createMigrationContext } from '../src/migrations/runner'
import * as bookmarksRepo from '../src/repos/bookmarks'
import * as tagsRepo from '../src/repos/tags'

const WS = 'WS0000000000000000000000000A'
const SCOPE = { workspaceId: WS, userId: 'local' }

describe('migration 197', () => {
  it('is registered in id order right after 196', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids.indexOf(197)).toBe(ids.indexOf(196) + 1)
  })

  it('creates both tables with partial natural-key indexes, idempotently', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    bookmarksMigration.up(ctx)
    bookmarksMigration.up(ctx)
    for (const table of ['bookmarks', 'bookmark_groups']) {
      const rows = raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
        .all(table)
      expect(rows).toHaveLength(1)
    }
    // The tombstone design depends on both indexes ignoring dead rows; assert
    // the WHERE clause survived (schema-ddl drops WHERE clauses).
    for (const name of ['bookmarks_natural_uq', 'bookmark_groups_natural_uq']) {
      const row = raw
        .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
        .get(name) as { sql: string } | undefined
      expect(row?.sql).toMatch(/WHERE\s+"?deleted_at"?\s+IS\s+NULL/i)
    }
  })
})

describe('bookmarks repository', () => {
  let db: LearningHubDB

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-bookmarks-'))
    db = await initDb({ path: join(dir, 'bookmarks.db') })
    // ensureSchema created the tables from schema.ts with FULL unique indexes
    // (it drops WHERE clauses); the migration replaces them with the partial
    // ones the tombstone design needs.
    bookmarksMigration.up(createMigrationContext(getRawDb()))
    db.insert(pageWorkspaces).values({ id: WS, name: 'Test', createdAt: Date.now() }).run()
    db.insert(workspacePages)
      .values({
        id: 'page_alpha',
        workspaceId: WS,
        kind: 'doc',
        title: 'Alpha page',
        properties: {},
        position: 'a0',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      .run()
  })

  it('refuses kinds it cannot verify, so nothing unverifiable is stored', () => {
    for (const kind of ['block', 'graph']) {
      const result = bookmarksRepo.addBookmark(SCOPE, { kind, target: 'anything' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.code).toBe('unknown_kind')
    }
    const count = getRawDb().prepare('SELECT COUNT(*) AS n FROM bookmarks').get() as { n: number }
    expect(count.n).toBe(0)
  })

  it('refuses a missing or trashed page and a non-URL target (400 territory)', () => {
    expect(bookmarksRepo.addBookmark(SCOPE, { kind: 'page', target: 'page_nope' }).ok).toBe(false)
    expect(bookmarksRepo.addBookmark(SCOPE, { kind: 'url', target: 'ftp://x' }).ok).toBe(false)
  })

  it('adds a page bookmark with the page title and a URL bookmark with a title snapshot', () => {
    const page = bookmarksRepo.addBookmark(SCOPE, { kind: 'page', target: 'page_alpha' })
    expect(page.ok && page.bookmark?.title).toBe('Alpha page')
    expect(page.ok && page.bookmark?.broken).toBe(false)
    const url = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/a',
      title: 'Example article',
    })
    expect(url.ok && url.bookmark?.title).toBe('Example article')
    // The same ref twice opens the existing row.
    const again = bookmarksRepo.addBookmark(SCOPE, { kind: 'page', target: 'page_alpha' })
    expect(again).toMatchObject({ ok: true, existing: true })
  })

  it('flags a trashed page as broken and revives it on restore with no action (rules 2, 6)', () => {
    db.update(workspacePages)
      .set({ deletedAt: Date.now(), updatedAt: Date.now() })
      .where(eq(workspacePages.id, 'page_alpha'))
      .run()
    let list = bookmarksRepo.listBookmarks(SCOPE)
    expect(list.ungrouped.find((b) => b.target === 'page_alpha')?.broken).toBe(true)
    db.update(workspacePages)
      .set({ deletedAt: null, updatedAt: Date.now() })
      .where(eq(workspacePages.id, 'page_alpha'))
      .run()
    list = bookmarksRepo.listBookmarks(SCOPE)
    expect(list.ungrouped.find((b) => b.target === 'page_alpha')?.broken).toBe(false)
  })

  it('reorders within and across groups with fractional keys (rule 3)', () => {
    const group = bookmarksRepo.createGroup(SCOPE, 'reading list')
    expect(group.ok).toBe(true)
    if (!group.ok || !group.group) return
    const first = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/1',
    })
    const second = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/2',
    })
    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok || !first.bookmark || !second.bookmark) return
    // Move second before first, into the group.
    const moved = bookmarksRepo.moveBookmark(SCOPE, second.bookmark.id, {
      groupId: group.group.id,
      afterId: first.bookmark.id,
    })
    expect(moved.ok).toBe(true)
    if (!moved.ok || !moved.bookmark) return
    expect(moved.bookmark.groupId).toBe(group.group.id)
    const list = bookmarksRepo.listBookmarks(SCOPE)
    const order = list.groups[0].bookmarks.map((b) => b.id)
    expect(order).toEqual([second.bookmark.id])
    // Ungrouped order stays fractional and stable.
    expect(list.ungrouped.map((b) => b.sortKey)).toEqual(
      [...list.ungrouped.map((b) => b.sortKey)].sort(),
    )
  })

  it('keeps or deletes a group’s bookmarks on group delete (rule 5)', () => {
    const keepGroup = bookmarksRepo.createGroup(SCOPE, 'keep me')
    const dropGroup = bookmarksRepo.createGroup(SCOPE, 'drop me')
    expect(keepGroup.ok && dropGroup.ok).toBe(true)
    if (!keepGroup.ok || !dropGroup.ok || !keepGroup.group || !dropGroup.group) return
    const a = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/keep',
      groupId: keepGroup.group.id,
    })
    const b = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/drop',
      groupId: dropGroup.group.id,
    })
    expect(a.ok && b.ok).toBe(true)
    bookmarksRepo.deleteGroup(SCOPE, keepGroup.group.id, { keep: true })
    bookmarksRepo.deleteGroup(SCOPE, dropGroup.group.id, { keep: false })
    const list = bookmarksRepo.listBookmarks(SCOPE)
    expect(list.ungrouped.some((x) => x.target === 'https://example.com/keep')).toBe(true)
    expect(
      list.groups.flatMap((g) => g.bookmarks).some((x) => x.target === 'https://example.com/drop'),
    ).toBe(false)
    // Group names are unique per user while live.
    expect(bookmarksRepo.createGroup(SCOPE, 'reading list').ok).toBe(false)
  })

  it('delete-and-recreate works on both natural keys (partial indexes ignore tombstones)', () => {
    const created = bookmarksRepo.createGroup(SCOPE, 'recreate me')
    expect(created.ok).toBe(true)
    if (!created.ok || !created.group) return
    bookmarksRepo.deleteGroup(SCOPE, created.group.id)
    const recreated = bookmarksRepo.createGroup(SCOPE, 'recreate me')
    expect(recreated.ok).toBe(true)

    const url = 'https://example.com/recreate'
    const first = bookmarksRepo.addBookmark(SCOPE, { kind: 'url', target: url })
    expect(first.ok && first.bookmark).toBeTruthy()
    if (!first.ok || !first.bookmark) return
    bookmarksRepo.removeBookmark(SCOPE, first.bookmark.id)
    const second = bookmarksRepo.addBookmark(SCOPE, { kind: 'url', target: url })
    expect(second.ok).toBe(true)
    if (second.ok) expect(second.existing).toBeUndefined()
  })

  it('refuses a group id from another workspace or another user on add and on move (5672)', () => {
    const OTHER_WS = { workspaceId: 'WS0000000000000000000000000B', userId: 'local' }
    const OTHER_USER = { workspaceId: WS, userId: 'someone-else' }
    const foreign = bookmarksRepo.createGroup(OTHER_WS, 'foreign workspace group')
    const sibling = bookmarksRepo.createGroup(OTHER_USER, 'other user group')
    expect(foreign.ok && sibling.ok).toBe(true)
    if (!foreign.ok || !sibling.ok || !foreign.group || !sibling.group) return

    for (const group of [foreign.group, sibling.group]) {
      const added = bookmarksRepo.addBookmark(SCOPE, {
        kind: 'url',
        target: `https://example.com/scope-${group.id}`,
        groupId: group.id,
      })
      expect(added.ok).toBe(false)
      if (!added.ok) expect(added.error.code).toBe('not_found')
    }
    // A group id that does not exist answers the same way, so the caller cannot tell them apart.
    const missing = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/scope-missing',
      groupId: 'bkg_missing',
    })
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.error.code).toBe('not_found')

    const mine = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/scope-move',
    })
    if (!mine.ok || !mine.bookmark) throw new Error('bookmark not created')
    for (const groupId of [foreign.group.id, sibling.group.id, 'bkg_missing']) {
      const moved = bookmarksRepo.moveBookmark(SCOPE, mine.bookmark.id, { groupId })
      expect(moved.ok).toBe(false)
      if (!moved.ok) expect(moved.error.code).toBe('not_found')
    }
    const row = getRawDb()
      .prepare('SELECT group_id AS g FROM bookmarks WHERE id = ?')
      .get(mine.bookmark.id) as { g: string | null }
    expect(row.g).toBeNull()
    const stored = getRawDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM bookmarks WHERE target LIKE 'https://example.com/scope-bkg%'",
      )
      .get() as { n: number }
    expect(stored.n).toBe(0)

    // A group of the caller's own still works on both paths.
    const own = bookmarksRepo.createGroup(SCOPE, 'own scoped group')
    if (!own.ok || !own.group) throw new Error('group not created')
    const ok = bookmarksRepo.moveBookmark(SCOPE, mine.bookmark.id, { groupId: own.group.id })
    expect(ok.ok).toBe(true)
    expect(
      bookmarksRepo.addBookmark(SCOPE, {
        kind: 'url',
        target: 'https://example.com/scope-own',
        groupId: own.group.id,
      }).ok,
    ).toBe(true)
  })
})

describe('tag bookmarks (PGS-050 and PGS-051)', () => {
  const scope = { workspaceId: WS, userId: 'local' }

  it('stores the registry id, follows a rename and reads broken once the tag is deleted', () => {
    const made = tagsRepo.createTag({ name: 'Physics' })
    expect(made.ok).toBe(true)
    if (!made.ok) return
    const added = bookmarksRepo.addBookmark(scope, { kind: 'tag', target: made.tag.id })
    expect(added.ok).toBe(true)
    let currentId = made.tag.id
    const flat = () => {
      const all = bookmarksRepo.listBookmarks(scope)
      return [...all.ungrouped, ...all.groups.flatMap((g) => g.bookmarks)].find(
        (b) => b.target === currentId,
      )
    }
    expect(flat()).toMatchObject({ title: 'Physics', broken: false })
    const renamed = tagsRepo.renameTag(currentId, 'Natural science')
    // A rename mints a new registry id; the bookmark follows it.
    if (renamed.ok) currentId = renamed.tag.id
    expect(currentId).not.toBe(made.tag.id)
    expect(flat()).toMatchObject({ title: 'Natural science', broken: false })
    const removed = tagsRepo.deleteTag(currentId, { force: true })
    expect(removed.ok).toBe(true)
    expect(flat()?.broken).toBe(true)
  })

  it('refuses a tag id that is not in the registry', () => {
    const result = bookmarksRepo.addBookmark(scope, { kind: 'tag', target: 'tag_missing' })
    expect(result.ok).toBe(false)
  })

  it('folds into the destination bookmark when two tags merge', () => {
    const a = tagsRepo.createTag({ name: 'Merge A' })
    const b = tagsRepo.createTag({ name: 'Merge B' })
    if (!a.ok || !b.ok) throw new Error('tags not created')
    expect(bookmarksRepo.addBookmark(scope, { kind: 'tag', target: a.tag.id }).ok).toBe(true)
    expect(bookmarksRepo.addBookmark(scope, { kind: 'tag', target: b.tag.id }).ok).toBe(true)
    expect(tagsRepo.mergeTags(a.tag.id, b.tag.id).ok).toBe(true)
    const all = bookmarksRepo.listBookmarks(scope)
    const mine = [...all.ungrouped, ...all.groups.flatMap((g) => g.bookmarks)].filter(
      (x) => x.kind === 'tag' && /^Merge/.test(x.title),
    )
    expect(mine).toHaveLength(1)
    expect(mine[0]).toMatchObject({ target: b.tag.id, title: 'Merge B', broken: false })
  })
})
