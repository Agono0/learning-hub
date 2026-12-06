/** Migration 683 and the reading source trash: delete, restore, purge, parent-purged refusal (S5-RV5j). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  createManualHighlight,
  createSource,
  deleteHighlight,
  deleteSource,
  getSource,
  getOrCreateSq3rSession,
  initDb,
  isSourceInTrash,
  listHighlights,
  listSourceTrash,
  purgeSource,
  purgeSourceTrash,
  readingStateRepo,
  restoreHighlight,
  restoreSource,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { listTombstones } from '../src/repos/sync-meta'
import { SKIP_TABLES } from '../src/sync'

/** The install's own workspace: every row these tests write is 'local' (716's default). */
const WS = 'local'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'st-')), 'db.sqlite') })
  setDb(db)
})
const NOW = new Date('2026-11-01T10:00:00.000Z')
const make = () => {
  const s = createSource({ kind: 'article', title: 'Trash me', content: 'body text' }, { db })!
  createManualHighlight({ sourceId: s.id, text: 'a highlight' }, { workspaceId: WS, db })
  getOrCreateSq3rSession(s.id, { workspaceId: WS, db })
  db.$client
    .prepare(
      `INSERT INTO reading_book_chapters (source_id, ordinal, spine_id, title, markdown) VALUES (?,0,'c1','Ch','md')`,
    )
    .run(s.id)
  return s
}

describe('migration 683', () => {
  it('is registered once, in order, and device-local', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 683)).toHaveLength(1)
    expect(SKIP_TABLES.has('source_trash')).toBe(true)
  })
})

describe('source trash', () => {
  it('delete moves everything to the trash with a tombstone, restore puts it back and drops the tombstone', () => {
    const s = make()
    expect(deleteSource(s.id, { workspaceId: WS, now: NOW, db })).toBe(true)
    expect(getSource(s.id, { workspaceId: WS, db })).toBeNull()
    expect(listHighlights({ sourceId: s.id, db })).toHaveLength(0)
    expect(listTombstones().some((t) => t.tableName === 'sources')).toBe(true)
    const [row] = listSourceTrash({ workspaceId: WS, now: NOW, db })
    expect(row?.highlightCount).toBe(1)
    const r = restoreSource(row!.id, { workspaceId: WS, now: NOW, db })
    expect(r).toMatchObject({ ok: true, sourceId: s.id, restoredHighlights: 1 })
    expect(getSource(s.id, { workspaceId: WS, db })?.title).toBe('Trash me')
    expect(listHighlights({ sourceId: s.id, db })).toHaveLength(1)
    expect(
      db.$client
        .prepare(`SELECT COUNT(*) n FROM reading_book_chapters WHERE source_id=?`)
        .get(s.id),
    ).toEqual({ n: 1 })
    expect(listTombstones().some((t) => t.tableName === 'sources')).toBe(false)
    expect(listSourceTrash({ workspaceId: WS, now: NOW, db })).toHaveLength(0)
  })

  it('refuses an expired restore and the purge job removes only expired rows', () => {
    const s = make()
    deleteSource(s.id, { workspaceId: WS, now: NOW, db })
    const [row] = listSourceTrash({ workspaceId: WS, now: NOW, db })
    const later = new Date(NOW.getTime() + 31 * 86_400_000)
    expect(restoreSource(row!.id, { workspaceId: WS, now: later, db })).toEqual({
      ok: false,
      reason: 'expired',
    })
    expect(purgeSourceTrash({ now: NOW, db })).toBe(0)
    expect(purgeSourceTrash({ now: later, db })).toBe(1)
    expect(restoreSource(row!.id, { workspaceId: WS, now: NOW, db })).toEqual({
      ok: false,
      reason: 'not-found',
    })
  })

  it('a highlight restore is refused once its source is purged', () => {
    const s = createSource({ kind: 'article', title: 'P', content: 'b' }, { db })!
    const h = createManualHighlight({ sourceId: s.id, text: 'gone soon' }, { workspaceId: WS, db })!
    const ht = deleteHighlight(h.id, { now: NOW, db })!
    deleteSource(s.id, { workspaceId: WS, now: NOW, db })
    const [row] = listSourceTrash({ workspaceId: WS, now: NOW, db })
    expect(isSourceInTrash(s.id, { now: NOW, db })).toBe(true)
    expect(purgeSource(row!.id, { workspaceId: WS, db })).toBe(true)
    expect(isSourceInTrash(s.id, { now: NOW, db })).toBe(false)
    expect(restoreHighlight(ht.id, { now: NOW, db })).toEqual({ ok: false, reason: 'source-gone' })
  })

  it('unknown source is not trashed', () => {
    expect(deleteSource(9999, { workspaceId: WS, db })).toBe(false)
  })
})

describe('source trash keeps the reading position and the annotation log', () => {
  it('puts both back under the old source id, and a snapshot without them still restores', () => {
    const s = make()
    const h = createManualHighlight({ sourceId: s.id, text: 'logged' }, { workspaceId: WS, db })!
    const raw = db.$client
    raw
      .prepare(
        `INSERT OR REPLACE INTO reading_positions (source_id, ordinal, char_offset, percent, updated_at) VALUES (?,3,120,0.4,'2026-11-01T09:00:00.000Z')`,
      )
      .run(s.id)
    raw
      .prepare(
        `INSERT INTO annotation_log (annotation_id, source_id, at, field, before, after, size) VALUES (?,?,?,?,?,?,0)`,
      )
      .run(h.id, s.id, '2026-11-01T09:01:00.000Z', 'note', null, 'n')
    const logBefore = raw
      .prepare(`SELECT COUNT(*) n FROM annotation_log WHERE source_id=?`)
      .get(s.id) as { n: number }
    expect(logBefore.n).toBeGreaterThan(0)
    deleteSource(s.id, { workspaceId: WS, now: NOW, db })
    expect(
      raw.prepare(`SELECT COUNT(*) n FROM reading_positions WHERE source_id=?`).get(s.id),
    ).toEqual({ n: 0 })
    expect(
      raw.prepare(`SELECT COUNT(*) n FROM annotation_log WHERE source_id=?`).get(s.id),
    ).toEqual({ n: 0 })
    const [row] = listSourceTrash({ workspaceId: WS, now: NOW, db })
    expect(restoreSource(row!.id, { workspaceId: WS, now: NOW, db }).ok).toBe(true)
    expect(
      raw
        .prepare(`SELECT ordinal, char_offset, percent FROM reading_positions WHERE source_id=?`)
        .get(s.id),
    ).toEqual({
      ordinal: 3,
      char_offset: 120,
      percent: 0.4,
    })
    expect(
      raw.prepare(`SELECT COUNT(*) n FROM annotation_log WHERE source_id=?`).get(s.id),
    ).toEqual(logBefore)
  })

  it('restores a snapshot written before the two tables were kept', () => {
    const s = make()
    deleteSource(s.id, { workspaceId: WS, now: NOW, db })
    const [row] = listSourceTrash({ workspaceId: WS, now: NOW, db })
    const full = db.$client
      .prepare(`SELECT snapshot_json j FROM source_trash WHERE id=?`)
      .get(row!.id) as { j: string }
    const snap = JSON.parse(full.j)
    delete snap.children.reading_positions
    delete snap.children.annotation_log
    db.$client
      .prepare(`UPDATE source_trash SET snapshot_json=? WHERE id=?`)
      .run(JSON.stringify(snap), row!.id)
    expect(restoreSource(row!.id, { workspaceId: WS, now: NOW, db })).toMatchObject({
      ok: true,
      sourceId: s.id,
    })
  })
})

describe('source trash keeps the document-keyed reading tables', () => {
  const NOWISO = '2026-11-01T09:00:00.000Z'
  it('brings back positions, bookmarks, PDF text, outline, order and reader highlights, and the document opens where it was', () => {
    const s = make()
    const raw = db.$client
    raw
      .prepare(
        `INSERT INTO reading_doc_positions (document_id, actor_id, page, fraction, page_count, mode, updated_at) VALUES (?,?,?,?,?,?,?)`,
      )
      .run(s.id, 'u1', 7, 0.35, 90, 'paged', NOWISO)
    raw
      .prepare(
        `INSERT INTO reading_bookmarks (bookmark_key, document_id, page, fraction, label, author_id, created_at) VALUES ('bk1',?,2,0.1,'x','u1',?)`,
      )
      .run(s.id, NOWISO)
    raw
      .prepare(
        `INSERT INTO pdf_pages (document_id, page, text, updated_at) VALUES (?,1,'page one',?)`,
      )
      .run(s.id, NOWISO)
    raw
      .prepare(`INSERT INTO pdf_outline (document_id, nodes_json, extracted_at) VALUES (?,'[]',?)`)
      .run(s.id, NOWISO)
    raw
      .prepare(
        `INSERT INTO pdf_reading_order (document_id, page, version, block_ids, created_at) VALUES (?,1,1,'["a"]',?)`,
      )
      .run(String(s.id), NOWISO)
    raw
      .prepare(
        `INSERT INTO reader_highlights (highlight_key, source_id, block_path, block_hash, quote, anchor_json, author_id, created_at, updated_at) VALUES ('rh1',?,'p/1','h','q','{}','u1',?,?)`,
      )
      .run(s.id, NOWISO, NOWISO)
    // an unrelated document must be left alone
    raw
      .prepare(
        `INSERT INTO reading_doc_positions (document_id, actor_id, page, fraction, mode, updated_at) VALUES (?,?,1,0,'scroll',?)`,
      )
      .run(s.id + 1000, 'u1', NOWISO)
    const count = (t: string, col: string) =>
      (
        raw
          .prepare(`SELECT COUNT(*) n FROM ${t} WHERE CAST(${col} AS TEXT)=?`)
          .get(String(s.id)) as {
          n: number
        }
      ).n
    deleteSource(s.id, { workspaceId: WS, now: NOW, db })
    for (const [t, c] of [
      ['reading_doc_positions', 'document_id'],
      ['reading_bookmarks', 'document_id'],
      ['pdf_pages', 'document_id'],
      ['pdf_outline', 'document_id'],
      ['pdf_reading_order', 'document_id'],
      ['reader_highlights', 'source_id'],
    ] as const)
      expect(count(t, c)).toBe(0)
    expect(
      raw
        .prepare(`SELECT COUNT(*) n FROM reading_doc_positions WHERE document_id=?`)
        .get(s.id + 1000),
    ).toEqual({ n: 1 })
    const [row] = listSourceTrash({ workspaceId: WS, now: NOW, db })
    expect(restoreSource(row!.id, { workspaceId: WS, now: NOW, db }).ok).toBe(true)
    expect(readingStateRepo.getPosition(s.id, 'u1')).toMatchObject({
      page: 7,
      fraction: 0.35,
      pageCount: 90,
      mode: 'paged',
    })
    for (const [t, c] of [
      ['reading_doc_positions', 'document_id'],
      ['reading_bookmarks', 'document_id'],
      ['pdf_pages', 'document_id'],
      ['pdf_outline', 'document_id'],
      ['pdf_reading_order', 'document_id'],
      ['reader_highlights', 'source_id'],
    ] as const)
      expect([t, count(t, c)]).toEqual([t, 1])
    expect(listHighlights({ sourceId: s.id, db })).toHaveLength(1)
  })

  it('a document trashed with no positions restores cleanly, and an old snapshot without the doc keys restores too', () => {
    const s = make()
    deleteSource(s.id, { workspaceId: WS, now: NOW, db })
    const [row] = listSourceTrash({ workspaceId: WS, now: NOW, db })
    const full = db.$client
      .prepare(`SELECT snapshot_json j FROM source_trash WHERE id=?`)
      .get(row!.id) as { j: string }
    const snap = JSON.parse(full.j)
    expect(snap.children['doc:reading_doc_positions']).toEqual([])
    for (const k of Object.keys(snap.children)) if (k.startsWith('doc:')) delete snap.children[k]
    db.$client
      .prepare(`UPDATE source_trash SET snapshot_json=? WHERE id=?`)
      .run(JSON.stringify(snap), row!.id)
    expect(restoreSource(row!.id, { workspaceId: WS, now: NOW, db })).toMatchObject({
      ok: true,
      sourceId: s.id,
    })
    expect(readingStateRepo.getPosition(s.id, 'u1')).toBeNull()
    expect(listHighlights({ sourceId: s.id, db })).toHaveLength(1)
  })
})
