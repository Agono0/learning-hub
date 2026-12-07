/**
 * Migration 524 and the capture organize repository (spec 17 files 26, 29, 53, 55, 57).
 *
 * The migration is registered in MIGRATIONS, so a fresh database already has the columns through
 * schema.ts; the tests still apply it directly twice, proving idempotence against a database that
 * predates it, the same stand-in the capture rules tests use for 230.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq, inArray, isNull } from 'drizzle-orm'
import { createMigrationContext } from '../src/migrations'
import { captureOrganizeMigration } from '../src/migrations/524-capture-organize'
import {
  captureOrganizeRepo as repo,
  createQuickCapture,
  getRawDb,
  initDb,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { captureMerges, captureSources, notes, quickCaptures } from '../src/schema'

let db: LearningHubDB
const now = new Date('2026-12-02T12:00:00Z')

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'corg-')), 'db.sqlite') })
  setDb(db)
  captureOrganizeMigration.up(createMigrationContext(getRawDb()))
  captureOrganizeMigration.up(createMigrationContext(getRawDb()))
})

function storedCapture(id: number) {
  return db.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()!
}

function capture(text: string, data: { tags?: string[]; url?: string; createdAt?: string } = {}) {
  const row = createQuickCapture({ text, tags: data.tags ?? [], sourceUrl: data.url ?? null })
  if (data.createdAt) {
    db.update(quickCaptures)
      .set({ createdAt: data.createdAt })
      .where(eq(quickCaptures.id, row.id))
      .run()
  }
  return row.id
}

describe('migration 524', () => {
  it('creates both tables and adds both capture columns, idempotently', () => {
    const tables = getRawDb()
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('capture_sources','capture_merges') ORDER BY name",
      )
      .all()
    expect(tables).toHaveLength(2)
    const cols = getRawDb().pragma('table_info("quick_captures")') as { name: string }[]
    expect(cols.map((c) => c.name)).toEqual(expect.arrayContaining(['folder', 'archived_at']))
  })

  it('creates the merge-key unique index and the source url-key index', () => {
    const idx = getRawDb()
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND name IN ('capture_merges_key_uq','capture_sources_url_key_idx') ORDER BY name",
      )
      .all()
    expect(idx).toHaveLength(2)
  })
})

describe('working set and archive', () => {
  it('lists captures newest first, without the discarded or the archived', () => {
    const a = capture('first', { createdAt: '2026-11-30T09:00:00Z' })
    const b = capture('second', { createdAt: '2026-12-01T09:00:00Z' })
    const c = capture('third', { createdAt: '2026-12-02T09:00:00Z' })
    db.update(quickCaptures)
      .set({ triageState: 3, processed: true, discardedAt: now.toISOString() })
      .where(eq(quickCaptures.id, b))
      .run()
    db.update(quickCaptures)
      .set({ archivedAt: now.toISOString() })
      .where(eq(quickCaptures.id, c))
      .run()
    expect(repo.listWorkingSet({ db }).map((x) => x.id)).toEqual([a])
    expect(repo.listArchived({ db }).map((x) => x.id)).toEqual([c])
  })

  it('reads a triaged capture as accepted through the processed flag', () => {
    const id = capture('done')
    db.update(quickCaptures).set({ processed: true }).where(eq(quickCaptures.id, id)).run()
    expect(repo.listWorkingSet({ db })[0]!.state).toBe('accepted')
  })

  it('restores archived captures to the working set', () => {
    const id = capture('old', { createdAt: '2026-10-01T09:00:00Z' })
    repo.archiveStale(14, { db, now })
    expect(repo.listWorkingSet({ db })).toHaveLength(0)
    expect(repo.restoreArchived([id], { db })).toBe(1)
    expect(repo.listWorkingSet({ db }).map((x) => x.id)).toEqual([id])
    expect(storedCapture(id).archivedAt).toBeNull()
  })
})

describe('merge', () => {
  it('previews a merge and writes nothing', () => {
    const a = capture('alpha body', { tags: ['bio'], url: 'https://a.org/1' })
    const b = capture('beta body', { tags: ['chem'] })
    const preview = repo.previewMerge([a, b], { db, now })
    expect(preview.ok).toBe(true)
    if (!preview.ok) return
    expect(preview.value.body).toContain('alpha body')
    expect(preview.value.body).toContain('beta body')
    expect(preview.value.tags).toEqual(expect.arrayContaining(['bio', 'chem']))
    expect(db.select().from(captureMerges).all()).toHaveLength(0)
    expect(storedCapture(a).triageState ?? 0).toBe(0)
  })

  it('merges into a note, discards the originals and keeps the undo record', () => {
    const a = capture('alpha body', { tags: ['bio'] })
    const b = capture('beta body')
    const merged = repo.mergeCaptures([a, b], { db, now })
    expect(merged.ok).toBe(true)
    if (!merged.ok) return
    expect(merged.value.daysLeft).toBe(30)
    const mergedNote = db.select().from(notes).where(eq(notes.id, merged.value.noteId)).all()[0]
    expect(mergedNote).toBeDefined()
    // The row, not the call: a merge that writes an empty note is the defect this guards.
    expect(mergedNote!.title.trim()).not.toBe('')
    expect(mergedNote!.content).toContain('alpha body')
    expect(mergedNote!.content).toContain('beta body')
    for (const id of [a, b]) {
      const row = storedCapture(id)
      expect(row.triageState).toBe(3)
      expect(row.discardedAt).not.toBeNull()
    }
    const listed = repo.listMerges({ db, now })
    expect(listed).toHaveLength(1)
    expect(listed[0]!.mergeKey).toBe(merged.value.mergeKey)
    expect(listed[0]!.count).toBe(2)
  })

  it('undoes a merge: originals come back as new, the note goes', () => {
    const a = capture('alpha body', { tags: ['bio'] })
    const b = capture('beta body')
    const merged = repo.mergeCaptures([a, b], { db, now })
    if (!merged.ok) throw new Error('merge failed')
    const undone = repo.undoMerge(merged.value.mergeKey, { db, now })
    expect(undone).toEqual({ ok: true, value: { restored: [a, b] } })
    for (const id of [a, b]) {
      const row = storedCapture(id)
      expect(row.triageState).toBe(0)
      expect(row.discardedAt).toBeNull()
    }
    expect(storedCapture(a).tags).toEqual(['bio'])
    expect(db.select().from(notes).where(eq(notes.id, merged.value.noteId)).all()).toHaveLength(0)
    expect(repo.listMerges({ db, now })).toHaveLength(0)
    expect(repo.undoMerge(merged.value.mergeKey, { db, now })).toMatchObject({
      ok: false,
      status: 409,
    })
  })

  it('refuses an unknown id, a single capture and a discarded original', () => {
    const a = capture('alpha body')
    const b = capture('beta body')
    expect(repo.mergeCaptures([a, 999999], { db, now })).toMatchObject({ ok: false, status: 404 })
    expect(repo.mergeCaptures([a], { db, now })).toMatchObject({ ok: false, status: 400 })
    db.update(quickCaptures)
      .set({ triageState: 3, processed: true, discardedAt: now.toISOString() })
      .where(eq(quickCaptures.id, b))
      .run()
    expect(repo.mergeCaptures([a, b], { db, now })).toMatchObject({ ok: false, status: 409 })
    expect(db.select().from(captureMerges).all()).toHaveLength(0)
  })

  it('keeps undone merges out of the undo list but on the audit table', () => {
    const a = capture('alpha body')
    const b = capture('beta body')
    const merged = repo.mergeCaptures([a, b], { db, now })
    if (!merged.ok) throw new Error('merge failed')
    repo.undoMerge(merged.value.mergeKey, { db, now })
    const rows = db.select().from(captureMerges).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.undoneAt).not.toBeNull()
  })
})

describe('split', () => {
  const two =
    'First paragraph stays long enough to stand alone.\n\nSecond paragraph also stands alone.'

  it('previews the cut and writes nothing', () => {
    const id = capture(two)
    const preview = repo.previewSplit(id, 'paragraph', { db })
    expect(preview.ok).toBe(true)
    if (!preview.ok) return
    expect(preview.value.parts).toHaveLength(2)
    expect(storedCapture(id).text).toBe(two)
    expect(repo.listWorkingSet({ db })).toHaveLength(1)
  })

  it('keeps the first piece on the original row and gives the rest their own', () => {
    const id = capture(two, { tags: ['bio'] })
    repo.setFolder([id], 'bio/unit 1', { db })
    const split = repo.splitCapture(id, 'paragraph', { db })
    expect(split.ok).toBe(true)
    if (!split.ok) return
    expect(split.value.ids).toHaveLength(2)
    expect(split.value.ids[0]).toBe(id)
    const [first, second] = split.value.ids.map(storedCapture)
    expect(first!.text).toContain('First paragraph')
    expect(second!.text).toContain('Second paragraph')
    expect(second!.tags).toEqual(['bio'])
    expect(second!.folder).toBe('bio/unit 1')
    expect(first!.createdAt < second!.createdAt).toBe(true)
  })

  it('refuses a capture with nothing to split and a discarded capture', () => {
    const one = capture('a single block')
    expect(repo.splitCapture(one, 'paragraph', { db })).toMatchObject({ ok: false, status: 400 })
    const gone = capture(two)
    db.update(quickCaptures)
      .set({ triageState: 3, processed: true, discardedAt: now.toISOString() })
      .where(eq(quickCaptures.id, gone))
      .run()
    expect(repo.splitCapture(gone, 'paragraph', { db })).toMatchObject({ ok: false, status: 409 })
  })
})

describe('tags', () => {
  it('renames a tag across captures and returns the writes for undo', () => {
    const a = capture('a', { tags: ['biolgy', 'cell'] })
    const b = capture('b', { tags: ['biolgy'] })
    capture('c', { tags: ['other'] })
    const changed = repo.changeTag({ kind: 'rename', from: 'biolgy', to: 'biology' }, { db })
    expect(changed.ok).toBe(true)
    if (!changed.ok) return
    expect(changed.value.affected).toBe(2)
    expect(storedCapture(a).tags).toEqual(['biology', 'cell'])
    expect(storedCapture(b).tags).toEqual(['biology'])
    repo.restoreTags(
      changed.value.writes.map((w) => ({ id: w.id, tags: w.before })),
      { db },
    )
    expect(storedCapture(a).tags).toEqual(['biolgy', 'cell'])
  })

  it('merges two tags into one and removes a tag everywhere', () => {
    const a = capture('a', { tags: ['bio', 'biology'] })
    const merged = repo.changeTag(
      { kind: 'merge', sources: ['bio', 'biology'], into: 'life' },
      { db },
    )
    expect(merged.ok).toBe(true)
    expect(storedCapture(a).tags).toEqual(['life'])
    const removed = repo.changeTag({ kind: 'remove', tag: 'life' }, { db })
    expect(removed.ok).toBe(true)
    expect(storedCapture(a).tags).toEqual([])
  })

  it('refuses a rename of a tag no capture has', () => {
    capture('a', { tags: ['bio'] })
    expect(repo.changeTag({ kind: 'rename', from: 'nope', to: 'x' }, { db })).toMatchObject({
      ok: false,
      status: 400,
    })
  })
})

describe('folders', () => {
  it('sets and clears folders on a list of captures', () => {
    const a = capture('a')
    const b = capture('b')
    expect(repo.setFolder([a, b], 'bio/unit 1', { db })).toBe(2)
    expect(storedCapture(a).folder).toBe('bio/unit 1')
    expect(repo.setFolder([a], null, { db })).toBe(1)
    expect(storedCapture(a).folder).toBeNull()
  })

  it('moves a folder subtree and dissolves a folder without deleting captures', () => {
    const a = capture('a')
    const b = capture('b')
    repo.setFolder([a], 'bio/unit 1', { db })
    repo.setFolder([b], 'bio/unit 2', { db })
    const moved = repo.changeFolder({ kind: 'move', from: 'bio', to: 'life' }, { db })
    expect(moved).toEqual({ ok: true, value: { affected: 2 } })
    expect(storedCapture(a).folder).toBe('life/unit 1')
    const dissolved = repo.changeFolder({ kind: 'dissolve', folder: 'life' }, { db })
    expect(dissolved).toEqual({ ok: true, value: { affected: 2 } })
    expect(storedCapture(a).folder).toBeNull()
    expect(storedCapture(b).folder).toBeNull()
    expect(repo.listWorkingSet({ db })).toHaveLength(2)
  })

  it('refuses to move a folder inside itself', () => {
    const a = capture('a')
    repo.setFolder([a], 'bio/unit 1', { db })
    expect(
      repo.changeFolder({ kind: 'move', from: 'bio', to: 'bio/deeper' }, { db }),
    ).toMatchObject({
      ok: false,
      status: 400,
    })
  })
})

describe('bulk', () => {
  it('tags and files many captures at once, with undo', () => {
    const a = capture('a', { tags: ['x'] })
    const b = capture('b')
    const bulk = repo.bulkTagMove([a, b], { addTags: ['exam'], course: 'BIO 101' }, { db })
    expect(bulk.ok).toBe(true)
    if (!bulk.ok) return
    expect(bulk.value.changed).toBe(2)
    expect(storedCapture(a).tags).toEqual(['x', 'exam'])
    expect(storedCapture(a).course).toBe('BIO 101')
    repo.undoBulk(
      bulk.value.writes.map((w) => ({ id: w.id, before: w.before })),
      { db },
    )
    expect(storedCapture(a).tags).toEqual(['x'])
    expect(storedCapture(a).course).toBeNull()
  })

  it('refuses a bulk change with nothing to do', () => {
    const a = capture('a')
    expect(repo.bulkTagMove([a], {}, { db })).toMatchObject({ ok: false, status: 400 })
  })
})

describe('link capture', () => {
  it('creates one capture per link and reports the url keys already stored', () => {
    const ids = repo.createLinkCaptures(
      [{ url: 'https://a.org/1' }, { url: 'https://b.org/2' }],
      ['read'],
      { db, now },
    )
    expect(ids).toHaveLength(2)
    const rows = db.select().from(quickCaptures).where(inArray(quickCaptures.id, ids)).all()
    expect(rows.map((r) => r.sourceUrl)).toEqual(['https://a.org/1', 'https://b.org/2'])
    expect(rows.every((r) => r.tags?.includes('read'))).toBe(true)
    const keys = repo.existingUrlKeys({ db })
    expect(keys).toHaveLength(2)
  })
})

describe('stale and digest input', () => {
  it('finds old unseen captures, leaves the accepted, filed and deferred alone', () => {
    const old = capture('old unseen', { createdAt: '2026-11-01T09:00:00Z' })
    const accepted = capture('old accepted', { createdAt: '2026-11-01T09:00:00Z' })
    db.update(quickCaptures)
      .set({ triageState: 1, processed: true })
      .where(eq(quickCaptures.id, accepted))
      .run()
    const deferred = capture('old deferred', { createdAt: '2026-11-01T09:00:00Z' })
    db.update(quickCaptures)
      .set({ triageState: 2, processed: true, deferredUntil: '2027-01-01' })
      .where(eq(quickCaptures.id, deferred))
      .run()
    const fresh = capture('fresh')
    const stale = repo.listStale(14, { db, now })
    expect(stale.map((s) => s.id)).toEqual([old])
    expect(stale[0]!.ageDays).toBe(31)
    expect(repo.listStale(14, { db, now }).map((s) => s.id)).not.toContain(fresh)
  })

  it('archives exactly the stale captures and reports the count', () => {
    const old = capture('old unseen', { createdAt: '2026-11-01T09:00:00Z' })
    capture('fresh')
    const result = repo.archiveStale(14, { db, now })
    expect(result).toEqual({ ids: [old], count: 1 })
    expect(storedCapture(old).archivedAt).not.toBeNull()
    expect(repo.archiveStale(14, { db, now })).toEqual({ ids: [], count: 0 })
  })

  it('marks a capture seen once triaged and filed once it has a course or folder', () => {
    const a = capture('a')
    repo.setFolder([a], 'bio', { db })
    const input = repo.digestInput({ db })
    const row = input.find((c) => c.id === a)!
    expect(row.seen).toBe(false)
    expect(row.filed).toBe(true)
    expect(row.source).toBe('composer')
    const b = capture('b', { url: 'https://a.org' })
    expect(repo.digestInput({ db }).find((c) => c.id === b)!.source).toBe('extension')
  })
})

describe('sources', () => {
  const book = {
    kind: 'book' as const,
    title: 'Molecular Biology of the Cell',
    authors: ['Alberts, Bruce'],
    year: 2014,
    url: null,
    publisher: 'Garland Science',
    container: null,
    doi: null,
    isbn: '9780815344322',
    pages: null,
  }

  it('adds, lists, updates and removes a source', () => {
    const added = repo.addSource(book, { db, now })
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(added.value.authors).toEqual(['Alberts, Bruce'])
    const listed = repo.listSources({ db })
    expect(listed).toHaveLength(1)
    const updated = repo.updateSource(added.value.id, { ...book, year: 2022 }, { db, now })
    expect(updated.ok).toBe(true)
    if (!updated.ok) return
    expect(updated.value.year).toBe(2022)
    expect(repo.removeSource(added.value.id, { db, now })).toBe(true)
    expect(repo.listSources({ db })).toHaveLength(0)
    expect(repo.removeSource(added.value.id, { db, now })).toBe(false)
    expect(repo.updateSource(added.value.id, book, { db, now })).toMatchObject({
      ok: false,
      status: 404,
    })
    const row = db.select().from(captureSources).where(eq(captureSources.id, added.value.id)).get()!
    expect(row.deletedAt).not.toBeNull()
  })

  it('restores a tombstoned source under the same id, and only once', () => {
    const added = repo.addSource(book, { db })
    expect(added.ok).toBe(true)
    if (!added.ok) return
    repo.removeSource(added.value.id, { db, now })
    expect(repo.listSources({ db })).toHaveLength(0)

    // The undo the delete's notice offers: the captures were never touched, so clearing the
    // tombstone puts the same row back under the same id.
    expect(repo.restoreSource(added.value.id, { db, now })).toBe(true)
    expect(repo.listSources({ db }).map((s) => s.id)).toEqual([added.value.id])
    expect(repo.restoreSource(added.value.id, { db, now })).toBe(false)
  })

  it('rejects a source with a bad ISBN and no title', () => {
    expect(repo.addSource({ ...book, isbn: '9780815344321' }, { db })).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(repo.addSource({ ...book, title: '  ' }, { db })).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(db.select().from(captureSources).all()).toHaveLength(0)
  })

  it('stores the url key for duplicate detection', () => {
    const added = repo.addSource(
      { ...book, kind: 'web', isbn: null, url: 'https://A.org/path/?utm_source=x#top' },
      { db },
    )
    expect(added.ok).toBe(true)
    const row = db.select().from(captureSources).all()[0]!
    expect(row.urlKey).toBeTruthy()
    const dupe = repo.addSource(
      { ...book, kind: 'web', isbn: null, url: 'https://a.org/path/' },
      { db },
    )
    expect(dupe.ok).toBe(true)
    const rows = db.select().from(captureSources).all()
    expect(rows[1]!.urlKey).toBe(rows[0]!.urlKey)
  })

  it('attaches captures to a source without duplicates', () => {
    const a = capture('a')
    const b = capture('b')
    const added = repo.addSource(book, { db })
    if (!added.ok) throw new Error('add failed')
    const attached = repo.attachCaptures(added.value.id, [a, b, a], { db })
    expect(attached.ok).toBe(true)
    if (!attached.ok) return
    expect(attached.value.captureIds).toEqual([a, b])
    expect(repo.attachCaptures(999999, [a], { db })).toMatchObject({ ok: false, status: 404 })
  })
})

describe('schema drift', () => {
  it('keeps capture columns nullable for sync merges from older devices', () => {
    const cols = getRawDb().pragma('table_info("quick_captures")') as {
      name: string
      notnull: number
    }[]
    for (const name of ['folder', 'archived_at']) {
      expect(cols.find((c) => c.name === name)!.notnull).toBe(0)
    }
    const merges = getRawDb().pragma('table_info("capture_merges")') as {
      name: string
      notnull: number
    }[]
    expect(merges.find((c) => c.name === 'note_id')!.notnull).toBe(0)
    expect(isNull(quickCaptures.archivedAt)).toBeTruthy()
  })
})
