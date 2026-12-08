/**
 * Confirming and rolling back a notes import (spec 15.6, IPT-001, IPT-004).
 *
 * The rules carried here: a confirm refuses anything but the dry run it is confirming, and refuses
 * an input that changed since that dry run, before it writes a single row; it creates the notes with
 * their provenance, their bullets and their links in one transaction; a repeat import skips, copies
 * or updates by the choice the user made; and a rollback removes what the job created and keeps any
 * note the user edited afterwards.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  confirmImportJob,
  createImportJob,
  getImportJob,
  importedObjects,
  initDb,
  listImportedObjects,
  noteBullets,
  noteLinks,
  notes,
  rollbackImportJob,
  setDb,
  type ImportableNote,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const T0 = '2026-12-01T10:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-notes-confirm-')), 'a.db') })
  setDb(db)
})

function job(fingerprint = 'fp-1', source: 'markdown-folder' | 'csv' = 'markdown-folder') {
  return createImportJob(
    { source, fingerprint, report: { pages: 0 }, payload: { notes: [] } },
    { db },
  )
}

const note = (over: Partial<ImportableNote> & { sourceKey: string }): ImportableNote => ({
  title: over.sourceKey,
  content: '',
  ...over,
})

const noteRows = () => db.select().from(notes).all()

describe('a confirm that is refused', () => {
  it('refuses a job that does not exist and writes nothing', () => {
    expect(() =>
      confirmImportJob(
        { workspaceId: null },
        999_999,
        { fingerprint: 'x', notes: [] },
        { db, nowIso: T0 },
      ),
    ).toThrow()
    expect(noteRows()).toEqual([])
  })

  it('refuses a fingerprint that is not the one the dry run stored, and leaves the job a dry run', () => {
    const made = job('fp-typed')
    expect(() =>
      confirmImportJob(
        { workspaceId: null },
        made.id,
        { fingerprint: 'fp-different', notes: [note({ sourceKey: 'a' })] },
        { db, nowIso: T0 },
      ),
    ).toThrow(/input changed/)
    expect(noteRows()).toEqual([])
    expect(getImportJob(made.id, { db })?.status).toBe('dry_run')
  })

  it('refuses to confirm the same job twice', () => {
    const made = job('fp-twice')
    confirmImportJob(
      { workspaceId: null },
      made.id,
      { fingerprint: 'fp-twice', notes: [note({ sourceKey: 'once' })] },
      { db, nowIso: T0 },
    )
    expect(() =>
      confirmImportJob(
        { workspaceId: null },
        made.id,
        { fingerprint: 'fp-twice', notes: [note({ sourceKey: 'again' })] },
        { db, nowIso: T0 },
      ),
    ).toThrow(/not a dry run/)
    expect(noteRows().filter((n) => n.title === 'again')).toEqual([])
  })
})

describe('a confirm that writes', () => {
  it('creates each page with its provenance and marks the job completed', () => {
    const made = job('fp-writes')
    const result = confirmImportJob(
      { workspaceId: null },
      made.id,
      {
        fingerprint: 'fp-writes',
        notes: [
          note({ sourceKey: 'Inbox/First.md', title: 'First', content: 'Hello' }),
          note({
            sourceKey: 'Inbox/Second.md',
            title: 'Second',
            content: 'With a property',
            properties: { mood: 'calm' },
            folderPath: 'Inbox',
          }),
        ],
      },
      { db, nowIso: T0 },
    )
    expect(result.created).toBe(2)
    expect(result.job.status).toBe('completed')
    expect(result.job.completedAt).toBe(T0)
    const rows = noteRows().filter((n) => n.title === 'First' || n.title === 'Second')
    expect(rows).toHaveLength(2)
    const first = rows.find((n) => n.title === 'First')!
    expect(first.fields).toMatchObject({
      source_path: 'Inbox/First.md',
      source_kind: 'markdown-folder',
      import_job_id: String(made.id),
    })
    expect(first.status).toBe('inbox')
    const second = rows.find((n) => n.title === 'Second')!
    expect(second.fields).toMatchObject({ mood: 'calm', source_folder: 'Inbox' })
    expect(getImportJob(made.id, { db })?.counts).toMatchObject({ created: 2, links: 0 })
  })

  it('records provenance per page under the lower-cased source key', () => {
    const made = job('fp-prov')
    confirmImportJob(
      { workspaceId: null },
      made.id,
      { fingerprint: 'fp-prov', notes: [note({ sourceKey: 'Folder/Mixed Case.md' })] },
      { db, nowIso: T0 },
    )
    const provenance = listImportedObjects('markdown-folder', { db }).filter(
      (row) => row.jobId === made.id,
    )
    expect(provenance).toHaveLength(1)
    expect(provenance[0]).toMatchObject({
      objectType: 'note',
      sourceKey: 'folder/mixed case.md',
      importedAt: T0,
    })
  })

  it('writes the bullets the body carries and counts them', () => {
    const made = job('fp-bullets')
    const result = confirmImportJob(
      { workspaceId: null },
      made.id,
      {
        fingerprint: 'fp-bullets',
        notes: [note({ sourceKey: 'b.md', content: '- one\n- two\nplain line\n* three' })],
      },
      { db, nowIso: T0 },
    )
    expect(result.bullets).toBe(3)
    const created = noteRows().find((n) => n.title === 'b.md')!
    const bullets = db.select().from(noteBullets).where(eq(noteBullets.noteId, created.id)).all()
    expect(bullets.map((b) => b.content)).toEqual(['one', 'two', 'three'])
    expect(bullets.map((b) => b.position)).toEqual([0, 1, 2])
  })

  it('resolves a link between two pages created in the same import, in either order', () => {
    const made = job('fp-links')
    const result = confirmImportJob(
      { workspaceId: null },
      made.id,
      {
        fingerprint: 'fp-links',
        notes: [
          note({ sourceKey: 'alpha.md', title: 'Alpha', content: 'See [[Beta]] for more.' }),
          note({ sourceKey: 'beta.md', title: 'Beta', content: 'Nothing here.' }),
        ],
      },
      { db, nowIso: T0 },
    )
    expect(result.links).toBe(1)
    const alpha = noteRows().find((n) => n.title === 'Alpha')!
    const beta = noteRows().find((n) => n.title === 'Beta')!
    const links = db.select().from(noteLinks).all()
    expect(links).toHaveLength(1)
    expect(links[0]).toMatchObject({ fromNoteId: alpha.id, toNoteId: beta.id })
  })

  it('does not link to a page that is not there', () => {
    const made = job('fp-dangling')
    const result = confirmImportJob(
      { workspaceId: null },
      made.id,
      {
        fingerprint: 'fp-dangling',
        notes: [note({ sourceKey: 'c.md', title: 'C', content: '[[Nowhere]]' })],
      },
      { db, nowIso: T0 },
    )
    expect(result.links).toBe(0)
    const c = noteRows().find((n) => n.title === 'C')!
    expect(db.select().from(noteLinks).where(eq(noteLinks.fromNoteId, c.id)).all()).toEqual([])
  })
})

describe('a repeat import', () => {
  const importOnce = (sourceKey: string, title: string, content: string, fingerprint: string) => {
    const made = job(fingerprint)
    confirmImportJob(
      { workspaceId: null },
      made.id,
      { fingerprint, notes: [note({ sourceKey, title, content })] },
      { db, nowIso: T0 },
    )
    return made
  }

  it('skips a page it has already imported, by default, and creates nothing', () => {
    importOnce('skip/one.md', 'Skipped page', 'First body', 'fp-skip-1')
    const second = job('fp-skip-2')
    const result = confirmImportJob(
      { workspaceId: null },
      second.id,
      {
        fingerprint: 'fp-skip-2',
        notes: [note({ sourceKey: 'skip/one.md', title: 'Skipped page', content: 'Second body' })],
      },
      { db, nowIso: '2026-12-02T10:00:00.000Z' },
    )
    expect(result).toMatchObject({ created: 0, skipped: 1, updated: 0, copied: 0 })
    const rows = noteRows().filter((n) => n.title === 'Skipped page')
    expect(rows).toHaveLength(1)
    expect(rows[0].content).toBe('First body')
  })

  it('copies a page under a numbered title when the user asks for a copy', () => {
    importOnce('copy/one.md', 'Copied page', 'Original', 'fp-copy-1')
    const second = job('fp-copy-2')
    const result = confirmImportJob(
      { workspaceId: null },
      second.id,
      {
        fingerprint: 'fp-copy-2',
        notes: [note({ sourceKey: 'copy/one.md', title: 'Copied page', content: 'Again' })],
        choice: 'copy',
      },
      { db, nowIso: '2026-12-02T10:00:00.000Z' },
    )
    expect(result).toMatchObject({ created: 0, copied: 1 })
    const rows = noteRows().filter((n) => n.title.startsWith('Copied page'))
    expect(rows.map((n) => n.title).sort()).toEqual(['Copied page', 'Copied page (2)'])
    const copy = rows.find((n) => n.title === 'Copied page (2)')!
    expect(copy.fields).toMatchObject({ import_copy: 'true' })
  })

  it('updates the page in place when the user asks for an update, and keeps a property the source does not mention', () => {
    importOnce('upd/one.md', 'Updated page', 'Before', 'fp-upd-1')
    const before = noteRows().find((n) => n.title === 'Updated page')!
    db.update(notes)
      .set({ fields: { ...before.fields, mood: 'kept' } })
      .where(eq(notes.id, before.id))
      .run()
    const second = job('fp-upd-2')
    const result = confirmImportJob(
      { workspaceId: null },
      second.id,
      {
        fingerprint: 'fp-upd-2',
        notes: [note({ sourceKey: 'upd/one.md', title: 'Updated page', content: 'After' })],
        choice: 'update',
      },
      { db, nowIso: '2026-12-02T10:00:00.000Z' },
    )
    expect(result).toMatchObject({ created: 0, updated: 1, skipped: 0 })
    const rows = noteRows().filter((n) => n.title === 'Updated page')
    expect(rows).toHaveLength(1)
    expect(rows[0].content).toBe('After')
    expect(rows[0].fields).toMatchObject({ mood: 'kept', import_job_id: String(second.id) })
    expect(rows[0].id).toBe(before.id)
  })
})

describe('rolling a job back', () => {
  it('removes what the job created, with its bullets and links, and marks the job rolled back', () => {
    const made = job('fp-roll')
    confirmImportJob(
      { workspaceId: null },
      made.id,
      {
        fingerprint: 'fp-roll',
        notes: [
          note({
            sourceKey: 'r/one.md',
            title: 'Roll one',
            content: '- a bullet\nSee [[Roll two]]',
          }),
          note({ sourceKey: 'r/two.md', title: 'Roll two', content: 'second' }),
        ],
      },
      { db, nowIso: T0 },
    )
    const one = noteRows().find((n) => n.title === 'Roll one')!
    const result = rollbackImportJob(made.id, { db, nowIso: '2026-12-03T10:00:00.000Z' })
    expect(result.removed).toBe(2)
    expect(result.kept).toEqual([])
    expect(result.job.status).toBe('rolled_back')
    expect(result.job.rolledBackAt).toBe('2026-12-03T10:00:00.000Z')
    expect(noteRows().filter((n) => n.title.startsWith('Roll '))).toEqual([])
    expect(db.select().from(noteBullets).where(eq(noteBullets.noteId, one.id)).all()).toEqual([])
    expect(db.select().from(noteLinks).where(eq(noteLinks.fromNoteId, one.id)).all()).toEqual([])
    expect(db.select().from(noteLinks).where(eq(noteLinks.toNoteId, one.id)).all()).toEqual([])
    expect(
      db.select().from(importedObjects).where(eq(importedObjects.jobId, made.id)).all(),
    ).toEqual([])
  })

  it('keeps a page the user edited after the import, and says why', () => {
    const made = job('fp-roll-edit')
    confirmImportJob(
      { workspaceId: null },
      made.id,
      {
        fingerprint: 'fp-roll-edit',
        notes: [
          note({ sourceKey: 'e/edited.md', title: 'Edited after', content: 'imported' }),
          note({ sourceKey: 'e/untouched.md', title: 'Untouched', content: 'imported' }),
        ],
      },
      { db, nowIso: T0 },
    )
    const edited = noteRows().find((n) => n.title === 'Edited after')!
    db.update(notes)
      .set({ content: 'my own words', updatedAt: '2026-12-02T09:00:00.000Z' })
      .where(eq(notes.id, edited.id))
      .run()
    const result = rollbackImportJob(made.id, { db, nowIso: '2026-12-03T10:00:00.000Z' })
    expect(result.removed).toBe(1)
    expect(result.kept).toHaveLength(1)
    expect(result.kept[0]).toMatchObject({ id: edited.id, title: 'Edited after' })
    expect(result.kept[0].reason).toBeTruthy()
    expect(noteRows().find((n) => n.id === edited.id)?.content).toBe('my own words')
    expect(noteRows().find((n) => n.title === 'Untouched')).toBeUndefined()
  })

  it('refuses to roll back a job that never completed, and one that does not exist', () => {
    const dry = job('fp-roll-dry')
    expect(() => rollbackImportJob(dry.id, { db, nowIso: T0 })).toThrow(/only a completed import/)
    expect(() => rollbackImportJob(999_999, { db, nowIso: T0 })).toThrow()
    expect(getImportJob(dry.id, { db })?.status).toBe('dry_run')
  })
})
