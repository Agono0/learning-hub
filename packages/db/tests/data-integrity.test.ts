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
  it('reports every check in a stable order, all clean on an empty install', async () => {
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
      'stale-link-index',
    ])
    expect(report.checks.every((check) => check.count === 0)).toBe(true)
    expect(report.scanIncomplete).toBe(false)
  })

  it('reports a link the index does not carry, and a row the page does not name (#4859)', async () => {
    const ctx = await setup()
    const { eq } = await import('drizzle-orm')
    const page = ctx.createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        title: 'Cells',
        markdown: 'the powerhouse is [[Mitochondria]]',
      },
      ctx.db,
    )
    // Rule 6: a page edited in the last minute is skipped, so the page has to be older than that for
    // the check to read it at all.
    ctx.db
      .update(ctx.schema.workspacePages)
      .set({ updatedAt: Date.now() - 10 * 60_000 })
      .where(eq(ctx.schema.workspacePages.id, page.id))
      .run()

    // Nothing indexed the link the page names.
    const missing = checkOf(ctx, 'stale-link-index')
    expect(missing.count).toBe(1)
    expect(missing.reasons).toEqual([{ reason: 'missing-link-row', count: 1 }])
    expect(missing.ids).toEqual([`${page.id}:Mitochondria`])

    // A row for a link the page does not name, beside the one it does.
    ctx.db
      .insert(ctx.schema.linkIndexRows)
      .values({
        id: 'row-1',
        workspaceId: ctx.workspaceId,
        pageId: page.id,
        targetKind: 'page',
        targetId: 'gone',
        linkType: 'link',
        context: 'b1',
        displayText: 'Gone',
        line: 0,
        contentHash: 'hash',
        resolvedKind: 'none',
        typedTarget: 'Gone',
        createdAt: Date.now(),
      })
      .run()
    const both = checkOf(ctx, 'stale-link-index')
    expect(both.count).toBe(2)
    expect(both.reasons).toEqual([
      { reason: 'missing-link-row', count: 1 },
      { reason: 'stale-link-row', count: 1 },
    ])
  })

  it('takes a trashed page out of search in the same operation that trashes it', async () => {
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
    const withTrash = () =>
      ctx.searchIndex(
        { workspaceId: ctx.workspaceId, query: 'photosynthesis', includeTrash: true },
        ctx.db,
      )
    expect(search()).toHaveLength(1)

    // The writer: trashing a page writes the index flag the page implies, in the same transaction.
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)
    expect(search()).toHaveLength(0)
    expect(withTrash()).toHaveLength(1)
    expect(checkOf(ctx, 'stale-search-rows').count).toBe(0)

    // Restoring clears it again.
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'restore' }, ctx.db)
    expect(search()).toHaveLength(1)
    expect(checkOf(ctx, 'stale-search-rows').count).toBe(0)
  })

  it('finds a search row whose trash flag is wrong, and repairs it', async () => {
    const ctx = await setup()
    const { eq } = await import('drizzle-orm')
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Chemistry', markdown: 'titration curves' },
      ctx.db,
    )
    ctx.indexPage(
      {
        pageId: page.id,
        workspaceId: ctx.workspaceId,
        entries: [{ blockId: 'b1', kind: 'block', text: 'titration curves' }],
        nowMs: Date.now(),
      },
      ctx.db,
    )
    const search = () =>
      ctx.searchIndex({ workspaceId: ctx.workspaceId, query: 'titration' }, ctx.db)
    ctx.changeStoredPageTree(page.id, ctx.workspaceId, { kind: 'trash' }, ctx.db)
    expect(search()).toHaveLength(0)

    // Plant the damage the check exists for: a row that says the page is live.
    ctx.db
      .update(ctx.schema.pageSearchIndex)
      .set({ trashed: false })
      .where(eq(ctx.schema.pageSearchIndex.pageId, page.id))
      .run()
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
    expect(checkOf(ctx, 'stale-search-rows').count).toBe(0)
  })

  it('finds the vector of a note that is gone, and clears it', async () => {
    const ctx = await setup()
    const { note } = ctx.createNote(
      { workspaceId: null },
      { title: 'Cell division', content: 'mitosis' },
      { db: ctx.db },
    )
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
    const b = ctx.createNote(
      { workspaceId: null },
      { title: 'Beta', content: 'the second one' },
      { db: ctx.db },
    ).note
    const a = ctx.createNote(
      { workspaceId: null },
      { title: 'Alpha', content: 'see [[Beta]]' },
      { db: ctx.db },
    ).note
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
