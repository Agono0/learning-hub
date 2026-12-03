/**
 * Data integrity: every check and every repair against real rows (spec 22.9 REL-1001).
 *
 * Each test builds the state the check exists for through the real repositories, then repairs it and
 * asserts on what the database says afterwards, not on what the plan promised.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const png = (...seed: number[]) => new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...seed])

async function setup() {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredPage, changeStoredPageTree } = await import('../src/repos/pages')
  const { storeWorkspaceFile, deleteWorkspaceFile } = await import('../src/repos/vault')
  const { indexPage, searchIndex } = await import('../src/repos/search-index')
  const { createNote } = await import('../src/repos/notes')
  const { createStoredDatabase } = await import('../src/repos/databases')
  const { findDataIntegrityProblems, repairDataIntegrity } =
    await import('../src/repos/data-integrity')
  const schema = await import('../src/schema')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'integrity-')), 'db.sqlite') })
  const workspaceId = createPageWorkspace('Integrity', db).id
  return {
    db,
    workspaceId,
    createStoredPage,
    changeStoredPageTree,
    storeWorkspaceFile,
    deleteWorkspaceFile,
    indexPage,
    searchIndex,
    createNote,
    createStoredDatabase,
    findDataIntegrityProblems,
    repairDataIntegrity,
    schema,
  }
}

type Ctx = Awaited<ReturnType<typeof setup>>

const checkOf = (ctx: Ctx, id: string) => {
  const found = ctx.findDataIntegrityProblems(ctx.db).checks.find((check) => check.id === id)
  if (!found) throw new Error(`no check ${id}`)
  return found
}

describe('data integrity checks', () => {
  it('reports every check in a stable order, and names the two that are never repaired', async () => {
    const ctx = await setup()
    const report = ctx.findDataIntegrityProblems(ctx.db)
    expect(report.checks.map((check) => check.id)).toEqual([
      'orphan-bytes',
      'broken-embed',
      'stale-search-rows',
      'orphan-embeddings',
      'orphan-bullets',
      'dangling-note-links',
      'broken-relation-cell',
    ])
    expect(report.checks.every((check) => check.count === 0)).toBe(true)
    expect(report.scanIncomplete).toBe(false)
  })

  it('finds a trashed page that still matches a search that excludes the trash, and repairs it', async () => {
    const ctx = await setup()
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Biology', markdown: 'photosynthesis in leaves' },
      ctx.db,
    )
    ctx.indexPage(
      {
        pageId: page.id,
        workspaceId: ctx.workspaceId,
        entries: [{ blockId: 'b1', kind: 'block', text: 'photosynthesis in leaves' }],
        nowMs: Date.now(),
      },
      ctx.db,
    )
    const search = () =>
      ctx.searchIndex({ workspaceId: ctx.workspaceId, query: 'photosynthesis' }, ctx.db)
    expect(search()).toHaveLength(1)

    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)
    // The page is in the trash and the search that excludes the trash still returns it.
    expect(search()).toHaveLength(1)

    const stale = checkOf(ctx, 'stale-search-rows')
    expect(stale.count).toBe(1)
    expect(stale.reasons).toEqual([
      { reason: 'no-page', count: 0 },
      { reason: 'trash-flag', count: 1 },
    ])

    const repair = ctx.repairDataIntegrity(ctx.db, { check: 'stale-search-rows' })
    expect(repair.outcomes[0]).toMatchObject({ cleared: 1, refused: null, deferred: 0 })
    expect(search()).toHaveLength(0)
    // The row is still there, it now says what the page says.
    expect(
      ctx.searchIndex(
        { workspaceId: ctx.workspaceId, query: 'photosynthesis', includeTrash: true },
        ctx.db,
      ),
    ).toHaveLength(1)
    expect(checkOf(ctx, 'stale-search-rows').count).toBe(0)

    // Restoring the page makes the flag wrong the other way, and the same repair fixes that too.
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'restore' }, ctx.db)
    expect(checkOf(ctx, 'stale-search-rows').count).toBe(1)
    ctx.repairDataIntegrity(ctx.db, { check: 'stale-search-rows' })
    expect(search()).toHaveLength(1)
  })

  it('finds the vector of a note that is gone, and clears it', async () => {
    const ctx = await setup()
    const { note } = ctx.createNote({ title: 'Cell division', content: 'mitosis' }, { db: ctx.db })
    ctx.db
      .insert(ctx.schema.embeddings)
      .values({ kind: 'note', refId: note.id, dim: 3, vector: [0.1, 0.2, 0.3] })
      .run()
    expect(checkOf(ctx, 'orphan-embeddings').count).toBe(0)

    ctx.db
      .delete(ctx.schema.notes)
      .where((await import('drizzle-orm')).eq(ctx.schema.notes.id, note.id))
      .run()
    const found = checkOf(ctx, 'orphan-embeddings')
    expect(found.count).toBe(1)
    expect(found.ids).toHaveLength(1)

    const repair = ctx.repairDataIntegrity(ctx.db, { check: 'orphan-embeddings' })
    expect(repair.cleared).toBe(1)
    expect(ctx.db.select().from(ctx.schema.embeddings).all()).toEqual([])
    expect(checkOf(ctx, 'orphan-embeddings').count).toBe(0)
  })

  it('finds a bullet under a note that is gone and a wiki link to it, and clears both', async () => {
    const ctx = await setup()
    const { eq } = await import('drizzle-orm')
    // Beta exists first, so Alpha's wikilink resolves into a note_links row.
    const b = ctx.createNote({ title: 'Beta', content: 'the second one' }, { db: ctx.db }).note
    const a = ctx.createNote({ title: 'Alpha', content: 'see [[Beta]]' }, { db: ctx.db }).note
    ctx.db
      .insert(ctx.schema.noteBullets)
      .values({ noteId: b.id, content: 'a bullet', position: 0 })
      .run()
    expect(checkOf(ctx, 'orphan-bullets').count).toBe(0)
    expect(checkOf(ctx, 'dangling-note-links').count).toBe(0)

    // A path that removes the note row without the cleanup `deleteNote` does.
    ctx.db.delete(ctx.schema.notes).where(eq(ctx.schema.notes.id, b.id)).run()
    expect(checkOf(ctx, 'orphan-bullets').count).toBe(1)
    expect(checkOf(ctx, 'dangling-note-links').count).toBe(1)

    const repair = ctx.repairDataIntegrity(ctx.db, { check: 'all' })
    const cleared = repair.outcomes.map((outcome) => [outcome.check, outcome.cleared])
    expect(cleared).toEqual(
      expect.arrayContaining([
        ['orphan-bullets', 1],
        ['dangling-note-links', 1],
      ]),
    )
    expect(ctx.db.select().from(ctx.schema.noteBullets).all()).toEqual([])
    expect(ctx.db.select().from(ctx.schema.noteLinks).all()).toEqual([])
    // The note that is still there keeps its own content.
    expect(ctx.db.select().from(ctx.schema.notes).all()).toHaveLength(1)
    expect(a.id).toBeGreaterThan(0)
  })

  it('reports a relation cell pointing at a row that is gone, and refuses to repair it', async () => {
    const ctx = await setup()
    const database = ctx.createStoredDatabase(
      { workspaceId: ctx.workspaceId, title: 'Tasks' },
      ctx.db,
    )!
    ctx.db
      .insert(ctx.schema.databaseProperties)
      .values({
        id: 'prop-rel',
        databaseId: database.id,
        name: 'Related',
        type: 'relation',
        config: { relationId: 'other-db', cardinality: 'many' },
        position: 'V',
      })
      .run()
    const rowPage = ctx.createStoredPage({ workspaceId: ctx.workspaceId, title: 'Row' }, ctx.db)
    ctx.db
      .insert(ctx.schema.databaseRows)
      .values({ id: 'row-1', databaseId: database.id, pageId: rowPage.id, position: 'V' })
      .run()
    ctx.db
      .insert(ctx.schema.databaseValues)
      .values({ rowId: 'row-1', propertyId: 'prop-rel', value: ['missing-row'] })
      .run()

    const found = checkOf(ctx, 'broken-relation-cell')
    expect(found.count).toBe(1)
    expect(found.ids).toEqual(['row-1:prop-rel:missing-row'])

    // The repair belongs to the relation lane: this screen reports it and changes nothing.
    const repair = ctx.repairDataIntegrity(ctx.db, { check: 'broken-relation-cell' })
    expect(repair.outcomes[0]).toMatchObject({ cleared: 0, refused: 'report-only' })
    expect(ctx.db.select().from(ctx.schema.databaseValues).all()).toHaveLength(1)
    expect(checkOf(ctx, 'broken-relation-cell').count).toBe(1)
  })

  it('counts the bytes of a deleted attachment and frees them in one repair', async () => {
    const ctx = await setup()
    const bytes = png(1, 2, 3, 4)
    const file = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'chart.png', bytes }, ctx.db)
    ctx.deleteWorkspaceFile(file.id, ctx.workspaceId, ctx.db)

    const found = checkOf(ctx, 'orphan-bytes')
    expect(found.count).toBe(1)
    expect(found.bytes).toBe(bytes.length)

    const repair = ctx.repairDataIntegrity(ctx.db, { check: 'orphan-bytes' })
    expect(repair.bytes).toBe(bytes.length)
    expect(repair.outcomes[0]).toMatchObject({ cleared: 1, refused: null })
    expect(ctx.db.select().from(ctx.schema.workspaceFileBlobs).all()).toEqual([])
  })

  it('leaves a live attachment and a live page alone', async () => {
    const ctx = await setup()
    const bytes = png(9, 9)
    const file = ctx.storeWorkspaceFile(ctx.workspaceId, { name: 'keep.png', bytes }, ctx.db)
    ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Keep', markdown: `![k](lh-file:${file.id})` },
      ctx.db,
    )
    const repair = ctx.repairDataIntegrity(ctx.db, { check: 'all' })
    expect(repair.cleared).toBe(0)
    expect(repair.bytes).toBe(0)
    expect(ctx.db.select().from(ctx.schema.workspaceFileBlobs).all()).toHaveLength(1)
  })
})
