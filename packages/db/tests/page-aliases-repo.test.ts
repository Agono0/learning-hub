/**
 * Page aliases (KNW-282, migration 711): the write path for the names a page answers to.
 *
 * The rules belong to `core/links/aliases.ts`; this file pins what the repository stores, what it
 * refuses to store, and what a removal reports. The rules carried here: an approved alias is stored
 * with the normalized form the resolver will match on, a refusal writes no row at all, the list of a
 * page's aliases never reorders, and a removal reports the typed names it leaves pointing at nothing
 * while links stored by id keep their target.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  addPageAlias,
  initDb,
  listPageAliases,
  listWorkspaceAliases,
  removePageAlias,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { linkIndexRows, pageWorkspaces, workspacePageAliases, workspacePages } from '../src/schema'

let db: LearningHubDB

const stamp = () => Math.random().toString(36).slice(2, 10)

function workspace(): string {
  const id = `ws-${stamp()}`
  db.insert(pageWorkspaces).values({ id, name: 'Notes', region: 'us', createdAt: 1 }).run()
  return id
}

function page(
  workspaceId: string,
  title: string,
  over: { deletedAt?: number | null } = {},
): string {
  const id = `pg-${stamp()}`
  db.insert(workspacePages)
    .values({
      id,
      workspaceId,
      kind: 'doc',
      title,
      properties: {},
      position: 'a0',
      createdAt: 1,
      updatedAt: 1,
      deletedAt: over.deletedAt ?? null,
    })
    .run()
  return id
}

/** A stored alias row, for the cases where the row is not written by the code under test. */
function legacyAlias(
  workspaceId: string,
  pageId: string,
  alias: string,
  normalized: string | null,
) {
  db.insert(workspacePageAliases)
    .values({ workspaceId, alias, normalized, pageId, legacyNoteId: null })
    .run()
}

function typedLink(
  workspaceId: string,
  pageId: string,
  typedTarget: string,
  resolvedKind: 'none' | 'alias' | 'title' | null,
) {
  db.insert(linkIndexRows)
    .values({
      id: `lk-${stamp()}`,
      workspaceId,
      pageId,
      targetKind: 'page',
      targetId: pageId,
      linkType: 'link',
      context: 'body',
      displayText: typedTarget,
      line: 1,
      contentHash: 'h',
      resolvedKind,
      typedTarget,
      createdAt: 1,
    })
    .run()
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-page-alias-')), 'a.db') })
  setDb(db)
})

describe('listing a page’s aliases', () => {
  it('is empty for a page that has none, and never carries another page’s', () => {
    const ws = workspace()
    const one = page(ws, 'One')
    const two = page(ws, 'Two')
    expect(listPageAliases({ workspaceId: ws, pageId: one }, { db })).toEqual([])
    addPageAlias({ workspaceId: ws, pageId: two, alias: 'Second name' }, { db })
    expect(listPageAliases({ workspaceId: ws, pageId: one }, { db })).toEqual([])
    expect(listPageAliases({ workspaceId: ws, pageId: two }, { db })).toEqual([
      { alias: 'Second name', normalized: 'second name' },
    ])
  })

  it('comes back in alias order, so the list never reorders between saves', () => {
    const ws = workspace()
    const pg = page(ws, 'Order')
    for (const alias of ['Charlie', 'alpha', 'Bravo']) {
      addPageAlias({ workspaceId: ws, pageId: pg, alias }, { db })
    }
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db }).map((r) => r.alias)).toEqual([
      'Bravo',
      'Charlie',
      'alpha',
    ])
  })

  it('fills in the normalized form for a row written before the column was', () => {
    const ws = workspace()
    const pg = page(ws, 'Legacy')
    legacyAlias(ws, pg, 'Café  Notes', null)
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db })).toEqual([
      { alias: 'Café  Notes', normalized: 'café notes' },
    ])
  })

  it('lists the whole workspace’s aliases for the clash check, and only that workspace’s', () => {
    const ws = workspace()
    const other = workspace()
    const one = page(ws, 'One')
    const two = page(ws, 'Two')
    addPageAlias({ workspaceId: ws, pageId: one, alias: 'first' }, { db })
    addPageAlias({ workspaceId: ws, pageId: two, alias: 'second' }, { db })
    const otherPage = page(other, 'Elsewhere')
    addPageAlias({ workspaceId: other, pageId: otherPage, alias: 'far away' }, { db })
    expect(listWorkspaceAliases(ws, db)).toEqual([
      { pageId: one, alias: 'first' },
      { pageId: two, alias: 'second' },
    ])
  })
})

describe('adding an alias', () => {
  it('stores the approved name with the normalized form the resolver matches on', () => {
    const ws = workspace()
    const pg = page(ws, 'Store')
    const check = addPageAlias({ workspaceId: ws, pageId: pg, alias: '  Café  Notes ' }, { db })
    expect(check).toEqual({ ok: true, alias: 'Café  Notes', normalized: 'café notes' })
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db })).toEqual([
      { alias: 'Café  Notes', normalized: 'café notes' },
    ])
  })

  it('writes no row when the name is empty or too long, and takes one at the limit', () => {
    const ws = workspace()
    const pg = page(ws, 'Limits')
    expect(addPageAlias({ workspaceId: ws, pageId: pg, alias: '   ' }, { db })).toEqual({
      ok: false,
      refused: 'empty',
    })
    expect(addPageAlias({ workspaceId: ws, pageId: pg, alias: 'x'.repeat(121) }, { db })).toEqual({
      ok: false,
      refused: 'too-long',
    })
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db })).toEqual([])
    expect(addPageAlias({ workspaceId: ws, pageId: pg, alias: 'y'.repeat(120) }, { db }).ok).toBe(
      true,
    )
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db })).toHaveLength(1)
  })

  it('takes twenty and refuses the twenty-first', () => {
    const ws = workspace()
    const pg = page(ws, 'Many')
    for (let i = 0; i < 20; i += 1) {
      expect(addPageAlias({ workspaceId: ws, pageId: pg, alias: `name ${i}` }, { db }).ok).toBe(
        true,
      )
    }
    expect(addPageAlias({ workspaceId: ws, pageId: pg, alias: 'name 20' }, { db })).toEqual({
      ok: false,
      refused: 'too-many',
    })
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db })).toHaveLength(20)
  })

  it('refuses a name another live page has as its title, and names that page', () => {
    const ws = workspace()
    const mine = page(ws, 'Mine')
    const other = page(ws, 'Roadmap')
    const check = addPageAlias({ workspaceId: ws, pageId: mine, alias: 'ROADMAP' }, { db })
    expect(check).toEqual({
      ok: false,
      refused: 'title-clash',
      owner: { pageId: other, title: 'Roadmap' },
    })
    expect(listPageAliases({ workspaceId: ws, pageId: mine }, { db })).toEqual([])
  })

  it('lets a name through when the only page holding that title is deleted', () => {
    const ws = workspace()
    const mine = page(ws, 'Mine')
    page(ws, 'Archived', { deletedAt: 5 })
    expect(addPageAlias({ workspaceId: ws, pageId: mine, alias: 'archived' }, { db }).ok).toBe(true)
  })

  it('refuses a name another page already owns, and the same name twice on one page', () => {
    const ws = workspace()
    const mine = page(ws, 'Mine')
    const other = page(ws, 'Other')
    addPageAlias({ workspaceId: ws, pageId: other, alias: 'Shared name' }, { db })
    expect(addPageAlias({ workspaceId: ws, pageId: mine, alias: 'shared  NAME' }, { db })).toEqual({
      ok: false,
      refused: 'alias-clash',
      owner: { pageId: other, title: 'Other' },
    })
    addPageAlias({ workspaceId: ws, pageId: mine, alias: 'Mine only' }, { db })
    expect(addPageAlias({ workspaceId: ws, pageId: mine, alias: 'mine only' }, { db })).toEqual({
      ok: false,
      refused: 'duplicate',
    })
    expect(listPageAliases({ workspaceId: ws, pageId: mine }, { db })).toHaveLength(1)
  })

  it('keeps the same name available in another workspace', () => {
    const ws = workspace()
    const other = workspace()
    addPageAlias({ workspaceId: ws, pageId: page(ws, 'Here'), alias: 'Common' }, { db })
    expect(
      addPageAlias({ workspaceId: other, pageId: page(other, 'There'), alias: 'Common' }, { db })
        .ok,
    ).toBe(true)
  })
})

describe('removing an alias', () => {
  it('removes the page’s own name and reports it removed', () => {
    const ws = workspace()
    const pg = page(ws, 'Removal')
    addPageAlias({ workspaceId: ws, pageId: pg, alias: 'Old name' }, { db })
    expect(removePageAlias({ workspaceId: ws, pageId: pg, alias: 'Old name' }, { db })).toEqual({
      removed: true,
      keptLinks: 0,
      pendingTargets: [],
    })
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db })).toEqual([])
  })

  it('matches the name by its normalized form, so the stored spelling need not be typed', () => {
    const ws = workspace()
    const pg = page(ws, 'Case')
    addPageAlias({ workspaceId: ws, pageId: pg, alias: 'Cafe Notes' }, { db })
    expect(
      removePageAlias({ workspaceId: ws, pageId: pg, alias: 'CAFE   NOTES' }, { db }).removed,
    ).toBe(true)
    expect(listPageAliases({ workspaceId: ws, pageId: pg }, { db })).toEqual([])
  })

  it('answers not removed, and deletes nothing, when the page does not own that name', () => {
    const ws = workspace()
    const mine = page(ws, 'Mine')
    const other = page(ws, 'Other')
    addPageAlias({ workspaceId: ws, pageId: other, alias: 'Theirs' }, { db })
    expect(removePageAlias({ workspaceId: ws, pageId: mine, alias: 'Theirs' }, { db })).toEqual({
      removed: false,
      keptLinks: 0,
      pendingTargets: [],
    })
    expect(listPageAliases({ workspaceId: ws, pageId: other }, { db })).toEqual([
      { alias: 'Theirs', normalized: 'theirs' },
    ])
  })

  it('reports the typed names left pointing at nothing, and leaves resolved ones out', () => {
    const ws = workspace()
    const pg = page(ws, 'Pending')
    addPageAlias({ workspaceId: ws, pageId: pg, alias: 'Old name' }, { db })
    typedLink(ws, pg, 'old name', 'none')
    typedLink(ws, pg, 'OLD  NAME', null)
    typedLink(ws, pg, 'Old name', 'alias')
    typedLink(ws, pg, 'Unrelated target', 'none')
    const result = removePageAlias({ workspaceId: ws, pageId: pg, alias: 'Old name' }, { db })
    expect(result.removed).toBe(true)
    expect(result.keptLinks).toBe(0)
    expect(result.pendingTargets).toEqual(['old name', 'OLD  NAME'])
  })

  it('does not report another workspace’s typed names', () => {
    const ws = workspace()
    const other = workspace()
    const pg = page(ws, 'Here')
    addPageAlias({ workspaceId: ws, pageId: pg, alias: 'Shared' }, { db })
    typedLink(other, page(other, 'There'), 'Shared', 'none')
    expect(
      removePageAlias({ workspaceId: ws, pageId: pg, alias: 'Shared' }, { db }).pendingTargets,
    ).toEqual([])
  })

  it('leaves the alias in place when the removal is refused', () => {
    const ws = workspace()
    const pg = page(ws, 'Stays')
    addPageAlias({ workspaceId: ws, pageId: pg, alias: 'Kept' }, { db })
    removePageAlias({ workspaceId: ws, pageId: pg, alias: 'Never had this' }, { db })
    expect(
      db.select().from(workspacePageAliases).where(eq(workspacePageAliases.pageId, pg)).all(),
    ).toHaveLength(1)
  })
})
