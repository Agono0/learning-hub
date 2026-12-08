/**
 * A purged page takes its ink with it (#3849).
 *
 * The purge follows SQLite's foreign keys, and the ink tables have none into `workspace_pages`: they
 * key a page as `page_key` = `<ownerType>:<ownerId>:<pageNo>`. Deleting by the page id alone matches
 * nothing, and deleting by `owner_id` would take another owner's ink whose id happened to match, so
 * the case that matters most here is the last one: a note whose id is the page's id keeps its ink.
 *
 * Real rows through the real purge. The ink rows are written directly because the question is what
 * the purge removes, not how the ink got there.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

async function setup() {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredPage, changeStoredPageTree, listStoredPageTrash, purgeStoredPageOperations } =
    await import('../src/repos/pages')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'page-purge-ink-')), 'db.sqlite'),
  })
  const workspaceId = createPageWorkspace('Ink purge', db).id
  return {
    db,
    workspaceId,
    createStoredPage,
    changeStoredPageTree,
    listStoredPageTrash,
    purgeStoredPageOperations,
  }
}

type Ctx = Awaited<ReturnType<typeof setup>>

/**
 * A row in `table`, filled from the table's own schema: every NOT NULL column without a default gets
 * a value of its type, and the rowid is left to the database.
 */
function insertRow(ctx: Ctx, table: string, values: Record<string, unknown>): void {
  const raw = ctx.db.$client
  const columns = raw.pragma(`table_info("${table}")`) as {
    name: string
    type: string
    notnull: number
    dflt_value: string | null
    pk: number
  }[]
  const filled: [string, unknown][] = [...Object.entries(values)]
  for (const column of columns) {
    if (filled.some(([name]) => name === column.name)) continue
    if (column.notnull === 0 || column.dflt_value !== null) continue
    if (column.pk > 0 && column.type.toUpperCase().includes('INT')) continue
    filled.push([column.name, column.type.toUpperCase().includes('INT') ? 1 : 'x'])
  }
  raw
    .prepare(
      `INSERT INTO "${table}" (${filled.map(([name]) => `"${name}"`).join(', ')}) VALUES (${filled
        .map(() => '?')
        .join(', ')})`,
    )
    .run(...filled.map(([, value]) => value as never))
}

const countWhere = (ctx: Ctx, table: string, column: string, value: string): number =>
  Number(
    (
      ctx.db.$client
        .prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE "${column}" = ?`)
        .get(value) as { n: number }
    ).n,
  )

/** The tombstone keys recorded for one table, in the order `sync_tombstones` holds them. */
const tombstoneKeys = (ctx: Ctx, table: string): string[] =>
  (
    ctx.db.$client
      .prepare(
        'SELECT record_key AS k FROM "sync_tombstones" WHERE table_name = ? ORDER BY record_key',
      )
      .all(table) as { k: string }[]
  ).map((row) => row.k)

/** One page's worth of ink: a page, two strokes, a region and a recognized page. */
function writeInk(ctx: Ctx, ownerType: string, ownerId: string): string {
  const pageKey = `${ownerType}:${ownerId}:0`
  insertRow(ctx, 'ink_pages', { page_key: pageKey, owner_type: ownerType, owner_id: ownerId })
  insertRow(ctx, 'ink_strokes', { page_key: pageKey, stroke_key: 'stroke-1' })
  insertRow(ctx, 'ink_strokes', { page_key: pageKey, stroke_key: 'stroke-2' })
  insertRow(ctx, 'ink_regions', { page_key: pageKey, region_key: 'region-1' })
  insertRow(ctx, 'ink_recognized_pages', {
    page_key: pageKey,
    owner_type: ownerType,
    owner_id: ownerId,
  })
  return pageKey
}

/** Trash the page, then purge the deletion operation it belongs to. */
function trashAndPurge(ctx: Ctx, pageId: string) {
  ctx.changeStoredPageTree(pageId, ctx.workspaceId, { kind: 'trash' }, ctx.db)
  const [entry] = ctx.listStoredPageTrash(ctx.workspaceId, Date.now(), '', ctx.db)
  expect(entry).toBeTruthy()
  return ctx.purgeStoredPageOperations(ctx.workspaceId, [entry!.operationId], ctx.db)
}

describe('a purged page takes its ink with it', () => {
  it('removes the ink keyed by the page, and leaves a note whose id matches', async () => {
    const ctx = await setup()
    const page = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Inked page', markdown: 'ink' },
      ctx.db,
    )
    const pageKey = writeInk(ctx, 'page', page.id)
    // The same id under another owner: the ink of a note that happens to share it must survive.
    const noteKey = writeInk(ctx, 'note', page.id)

    expect(trashAndPurge(ctx, page.id)).toEqual([page.id])

    expect(countWhere(ctx, 'ink_pages', 'page_key', pageKey)).toBe(0)
    expect(countWhere(ctx, 'ink_strokes', 'page_key', pageKey)).toBe(0)
    expect(countWhere(ctx, 'ink_regions', 'page_key', pageKey)).toBe(0)
    expect(countWhere(ctx, 'ink_recognized_pages', 'page_key', pageKey)).toBe(0)

    expect(countWhere(ctx, 'ink_pages', 'page_key', noteKey)).toBe(1)
    expect(countWhere(ctx, 'ink_strokes', 'page_key', noteKey)).toBe(2)
    expect(countWhere(ctx, 'ink_regions', 'page_key', noteKey)).toBe(1)
    expect(countWhere(ctx, 'ink_recognized_pages', 'page_key', noteKey)).toBe(1)

    // The three enrolled tables are tombstoned, keyed the way the merge keys them, so a peer that
    // still holds this ink drops it instead of merging it back (#5080). The note's ink is not
    // tombstoned: it is a different key, and it is not going anywhere.
    expect(tombstoneKeys(ctx, 'ink_pages')).toEqual([`page:${pageKey}`])
    expect(tombstoneKeys(ctx, 'ink_strokes')).toEqual([
      `page:${pageKey}:stroke:stroke-1`,
      `page:${pageKey}:stroke:stroke-2`,
    ])
    expect(tombstoneKeys(ctx, 'ink_regions')).toEqual([`page:${pageKey}:region:region-1`])
    expect(tombstoneKeys(ctx, 'ink_recognized_pages')).toEqual([])
  })

  it('leaves the ink of a page that is not being purged alone', async () => {
    const ctx = await setup()
    const kept = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Kept', markdown: 'ink' },
      ctx.db,
    )
    const purged = ctx.createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Purged', markdown: 'ink' },
      ctx.db,
    )
    const keptKey = writeInk(ctx, 'page', kept.id)
    writeInk(ctx, 'page', purged.id)

    expect(trashAndPurge(ctx, purged.id)).toEqual([purged.id])
    expect(countWhere(ctx, 'ink_pages', 'page_key', keptKey)).toBe(1)
    expect(countWhere(ctx, 'ink_strokes', 'page_key', keptKey)).toBe(2)
  })
})
