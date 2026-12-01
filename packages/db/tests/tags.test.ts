/**
 * Tag registry (spec 04.02 PGS-050, migration 196): migration idempotency
 * and backfill collisions, partial natural-key indexes, tombstone-plus-relink
 * rename and merge in one transaction with a one-step undo, parent-delete
 * confirmation, Arabic names without truncation, contrast refusal with the
 * measured ratio, and the paginated tag view.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { getRawDb, initDb, quickCaptures, quotes, type LearningHubDB } from '../src/index'
import type { RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { tagsRegistryMigration } from '../src/migrations/196-tags-registry'
import { createMigrationContext } from '../src/migrations/runner'
import * as tagsRepo from '../src/repos/tags'

describe('migration 196', () => {
  it('stays unclaimed in the registry until the integrator registers it', () => {
    expect(MIGRATIONS.some((m) => m.id === 196)).toBe(false)
  })

  it('creates both tables with partial natural-key indexes, idempotently, and backfills with a collision report', () => {
    const raw = new Database(':memory:')
    raw.exec(
      `CREATE TABLE quick_captures (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, tags TEXT);
       INSERT INTO quick_captures (text, tags) VALUES
         ('first', '["Biology", "أحياء"]'),
         ('second', '["biology", "احياء"]'),
         ('third', '["reading"]');`,
    )
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    tagsRegistryMigration.up(ctx)
    tagsRegistryMigration.up(ctx)

    const tagRows = raw
      .prepare('SELECT name_normalized AS key, display_name AS name FROM tags')
      .all() as { key: string; name: string }[]
    // Biology/biology collide by case fold; أحياء/احياء collide by alef fold; reading is distinct.
    expect(tagRows).toHaveLength(3)
    expect(tagRows).toEqual(
      expect.arrayContaining([
        { key: 'احياء', name: 'أحياء' },
        { key: 'biology', name: 'Biology' },
        { key: 'reading', name: 'reading' },
      ]),
    )
    // Two captures link to biology, two to the Arabic tag, one to reading.
    expect(raw.prepare('SELECT COUNT(*) AS n FROM tag_links').get()).toEqual({ n: 5 })
    // The second up() created nothing twice.
    expect(raw.prepare('SELECT COUNT(*) AS n FROM tags').get()).toEqual({ n: 3 })

    const collisions = info.mock.calls.map((call) => String(call[0])).join('\n')
    expect(collisions).toContain('biology')
    expect(collisions).toContain('احياء')
    info.mockRestore()

    // The tombstone design depends on both indexes ignoring dead rows; assert
    // the WHERE clause survived (schema-ddl drops WHERE clauses, so this is
    // the one property that can silently regress).
    for (const name of ['tags_name_normalized_uq', 'tag_links_natural_uq']) {
      const row = raw
        .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
        .get(name) as { sql: string } | undefined
      expect(row?.sql).toMatch(/WHERE\s+"?deleted_at"?\s+IS\s+NULL/i)
    }
  })
})

describe('tags repository', () => {
  let db: LearningHubDB

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-tags-'))
    db = await initDb({ path: join(dir, 'tags.db') })
    // ensureSchema created the tables from schema.ts with FULL unique indexes
    // (it drops WHERE clauses); the migration replaces them with the partial
    // ones the tombstone design needs.
    tagsRegistryMigration.up(createMigrationContext(getRawDb()))
  })

  it('creates and reopens by normalized name (rule 1), keeping Arabic whole (rule 4)', () => {
    const first = tagsRepo.createTag({ name: 'Biology' })
    expect(first.ok).toBe(true)
    if (first.ok) expect(first.existing).toBeUndefined()
    const again = tagsRepo.createTag({ name: 'BIOLOGY' })
    expect(again).toMatchObject({ ok: true, existing: true })
    if (first.ok && again.ok) expect(again.tag.id).toBe(first.tag.id)

    const arabic = tagsRepo.createTag({ name: 'علم الأحياء الدقيقة' })
    expect(arabic.ok && arabic.tag.name).toBe('علم الأحياء الدقيقة')
    const variant = tagsRepo.createTag({ name: 'علم الاحياء الدقيقه' })
    expect(variant).toMatchObject({ ok: true, existing: true })
  })

  it('refuses a failing color with the measured ratio (rule 7)', () => {
    const result = tagsRepo.createTag({ name: 'washed', color: '#fefefe' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.code).toBe('contrast')
      if (result.error.code === 'contrast') {
        expect(result.error.ratio).toBeLessThan(result.error.minimum)
        expect(result.error.theme).toBe('light')
      }
    }
    expect(tagsRepo.createTag({ name: 'tinted', color: '#6366f1' }).ok).toBe(true)
  })

  it('nests under a parent and shows the parent in the tree (rule 3)', () => {
    const parent = tagsRepo.createTag({ name: 'science' })
    expect(parent.ok).toBe(true)
    if (!parent.ok) return
    const child = tagsRepo.createTag({ name: 'cells', parentId: parent.tag.id })
    expect(child.ok).toBe(true)
    const missing = tagsRepo.createTag({ name: 'orphan', parentId: 'tag_nope' })
    expect(missing).toMatchObject({ ok: false, error: { code: 'parent_missing' } })
    const tree = tagsRepo.tagTree()
    const science = tree.find((node) => node.name === 'science')
    expect(science?.children.map((c) => c.name)).toEqual(['cells'])
  })

  it('renames as tombstone-plus-relink in one transaction, with a one-step undo (rule 2)', () => {
    const created = tagsRepo.createTag({ name: 'to-rename' })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    db.insert(quickCaptures)
      .values({ text: 'uses the tag', tags: ['to-rename'] })
      .run()
    const renamed = tagsRepo.renameTag(created.tag.id, 'renamed-tag')
    expect(renamed.ok).toBe(true)
    if (!renamed.ok) return
    // The old row is a tombstone, never hard-deleted.
    const tombstones = getRawDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM tags WHERE name_normalized = 'to-rename' AND deleted_at IS NOT NULL",
      )
      .get() as { n: number }
    expect(tombstones.n).toBe(1)
    // The JSON-array usage was rewritten through the seam.
    const capture = db
      .select()
      .from(quickCaptures)
      .all()
      .find((row) => row.text === 'uses the tag')
    expect(capture?.tags).toEqual(['renamed-tag'])
    // Undo runs the inverse rename in one step: the renamed row tombstones and
    // a fresh row carries the old name again.
    renamed.undo?.()
    expect(tagsRepo.getTag(renamed.tag.id)).toBeNull()
    expect(tagsRepo.listTags().some((t) => t.name === 'to-rename')).toBe(true)
    // The undone name is free again, and so is a tombstoned name generally
    // (the partial index ignores tombstones): delete-and-recreate works.
    const gone = tagsRepo.listTags().find((t) => t.name === 'to-rename')
    expect(gone).toBeDefined()
    if (gone) {
      expect(tagsRepo.deleteTag(gone.id).ok).toBe(true)
      const recreated = tagsRepo.createTag({ name: 'to-rename' })
      expect(recreated.ok).toBe(true)
      if (recreated.ok) expect(recreated.existing).toBeUndefined()
    }
  })

  it('merges as tombstone-plus-relink, folding duplicate links', () => {
    const a = tagsRepo.createTag({ name: 'merge-a' })
    const b = tagsRepo.createTag({ name: 'merge-b' })
    expect(a.ok && b.ok).toBe(true)
    if (!a.ok || !b.ok) return
    db.insert(quotes)
      .values({ text: 'q1', author: 'x', tags: ['merge-a'] })
      .run()
    db.insert(quotes)
      .values({ text: 'q2', author: 'x', tags: ['merge-b'] })
      .run()
    db.insert(quotes)
      .values({ text: 'q3', author: 'x', tags: ['merge-a', 'merge-b'] })
      .run()
    const link = (tagId: string, quoteText: string) => {
      const quote = db
        .select()
        .from(quotes)
        .all()
        .find((row) => row.text === quoteText)
      getRawDb()
        .prepare(
          'INSERT OR IGNORE INTO tag_links (id, tag_id, target_kind, target_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(`tgl_test_${tagId}_${quoteText}`, tagId, 'quote', String(quote?.id), 'now', 'now')
    }
    link(a.tag.id, 'q1')
    link(a.tag.id, 'q3')
    link(b.tag.id, 'q3')

    const merged = tagsRepo.mergeTags(a.tag.id, b.tag.id)
    expect(merged.ok).toBe(true)
    // q3's duplicate folded: a→q1 moved onto the target, a→q3 was tombstoned,
    // so the target ends with its own q3 link plus the moved q1 link.
    const liveLinks = getRawDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM tag_links WHERE tag_id = ? AND deleted_at IS NULL AND id LIKE 'tgl_test_%'",
      )
      .get(b.tag.id) as { n: number }
    expect(liveLinks.n).toBe(2)
    const folded = getRawDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM tag_links WHERE tag_id = ? AND deleted_at IS NOT NULL AND id LIKE 'tgl_test_%'",
      )
      .get(a.tag.id) as { n: number }
    expect(folded.n).toBe(1)
    const source = getRawDb()
      .prepare('SELECT deleted_at AS d FROM tags WHERE id = ?')
      .get(a.tag.id) as { d: string | null }
    expect(source.d).not.toBeNull()
    // Usages took the target's display name.
    const q1 = db
      .select()
      .from(quotes)
      .all()
      .find((row) => row.text === 'q1')
    expect(q1?.tags).toEqual(['merge-b'])
  })

  it('asks before deleting a parent, then rehomes children with force (rule 3)', () => {
    const parent = tagsRepo.createTag({ name: 'del-parent' })
    expect(parent.ok).toBe(true)
    if (!parent.ok) return
    const child = tagsRepo.createTag({ name: 'del-child', parentId: parent.tag.id })
    expect(child.ok).toBe(true)
    if (!child.ok) return
    const refused = tagsRepo.deleteTag(parent.tag.id)
    expect(refused.ok).toBe(false)
    if (!refused.ok && refused.error.code === 'has_children')
      expect(refused.error.children.map((c) => c.name)).toEqual(['del-child'])
    const deleted = tagsRepo.deleteTag(parent.tag.id, { force: true })
    expect(deleted.ok).toBe(true)
    // The child moved up to the deleted tag's own parent (none here) instead of being deleted.
    expect(tagsRepo.getTag(child.tag.id)?.parentId).toBeNull()
  })

  it('counts without loading rows and paginates the filtered view (rule 6)', () => {
    const created = tagsRepo.createTag({ name: 'big-tag' })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    const insert = getRawDb().prepare(
      'INSERT INTO tag_links (id, tag_id, target_kind, target_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    for (let i = 0; i < 120; i += 1)
      insert.run(`tgl_big_${i}`, created.tag.id, 'quote', `big-${i}`, 'now', 'now')
    const view = tagsRepo.getTagView(created.tag.id, { limit: 50, offset: 100 })
    expect(view?.total).toBe(120)
    expect(view?.items).toHaveLength(20)
    const withCounts = tagsRepo.listTags({ withCounts: true })
    expect(withCounts.find((t) => t.name === 'big-tag')?.count).toBe(120)
  })
})
