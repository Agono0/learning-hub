/**
 * Duplicate a page (spec 04.40 PGS-510, PGS-514): properties, icon and blocks are copied with new
 * ids, links among copied pages point at the copies, nothing from other tables follows, the copy
 * goes after the original with a Copy name, children come only when asked, and a refusal leaves no
 * page behind and the source untouched.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, pageWorkspaces, workspacePages, type LearningHubDB } from '../src/index'
import { createStoredPage, getStoredPage, listStoredPages } from '../src/repos/pages'
import { readPageBlocks } from '../src/repos/blocks'
import { duplicateStoredPage } from '../src/repos/page-duplicate'
import { listPageAudit } from '../src/repos/page-audit'

const WS = '01ARZ3NDEKTSV4RRFFQ69G5FAX'
const OTHER = '01ARZ3NDEKTSV4RRFFQ69G5FAY'

describe('duplicateStoredPage', () => {
  let db: LearningHubDB
  let rootId: string
  let childId: string
  let siblingId: string

  beforeAll(async () => {
    db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-dup-')), 'dup.db') })
    db.insert(pageWorkspaces).values({ id: WS, name: 'Dup', createdAt: 1 }).run()
    db.insert(pageWorkspaces).values({ id: OTHER, name: 'Other', createdAt: 1 }).run()
    const root = createStoredPage({ workspaceId: WS, title: 'Plan', markdown: 'Alpha\n\nBeta' }, db)
    rootId = root.id
    const child = createStoredPage(
      { workspaceId: WS, title: 'Child', parentId: root.id, markdown: 'Child body' },
      db,
    )
    childId = child.id
    siblingId = createStoredPage({ workspaceId: WS, title: 'After', markdown: 'x' }, db).id
    db.update(workspacePages).set({ locked: true }).where(eq(workspacePages.id, siblingId)).run()
    db.update(workspacePages)
      .set({ icon: '📘', width: 800, properties: { accent: 'sky' } })
      .where(eq(workspacePages.id, rootId))
      .run()
  })

  it('copies the page after the original with new ids and leaves the source alone', () => {
    const before = readPageBlocks(rootId, db)
    const done = duplicateStoredPage({ workspaceId: WS, pageId: rootId, actorId: 'me' }, db)
    expect(done.ok).toBe(true)
    if (!done.ok) return
    expect(done.title).toBe('Plan Copy')
    expect(done.copied).toBe(1)
    const copy = getStoredPage(done.pageId, WS, db)!.page
    expect(copy).toMatchObject({ icon: '📘', width: 800, parentId: null })
    expect(copy.properties).toEqual({ accent: 'sky' })
    const blocks = readPageBlocks(done.pageId, db)
    expect(blocks.map((b) => b.text.map((r) => r.t).join(''))).toEqual(['Alpha', 'Beta'])
    const oldIds = new Set(before.map((b) => b.id))
    for (const b of blocks) {
      expect(oldIds.has(b.id)).toBe(false)
      expect(b.pageId).toBe(done.pageId)
    }
    expect(readPageBlocks(rootId, db).map((b) => b.id)).toEqual(before.map((b) => b.id))
    const top = listStoredPages(WS, false, db)
      .filter((p) => p.parentId === null)
      .sort((a, b) => (a.position < b.position ? -1 : 1))
      .map((p) => p.title)
    expect(top).toEqual(['Plan', 'Plan Copy', 'After'])
    const second = duplicateStoredPage({ workspaceId: WS, pageId: rootId, actorId: 'me' }, db)
    expect(second.ok && second.title).toBe('Plan Copy 2')
  })

  it('takes children only when asked and rewrites links among the copied pages', () => {
    const linker = createStoredPage(
      { workspaceId: WS, title: 'Linker', parentId: rootId, markdown: 'See [[Child]] now' },
      db,
    )
    const deep = duplicateStoredPage(
      { workspaceId: WS, pageId: rootId, actorId: 'me', withChildren: true },
      db,
    )
    expect(deep.ok).toBe(true)
    if (!deep.ok) return
    expect(deep.copied).toBe(3)
    const kids = listStoredPages(WS, false, db).filter((p) => p.parentId === deep.pageId)
    expect(kids.map((k) => k.title).sort()).toEqual(['Child', 'Linker'])
    expect(kids.every((k) => k.id !== childId && k.id !== linker.id)).toBe(true)
    const copiedLinker = kids.find((k) => k.title === 'Linker')!
    const copiedChild = kids.find((k) => k.title === 'Child')!
    const ref = readPageBlocks(copiedLinker.id, db)
      .flatMap((b) => b.text)
      .find((r) => r.ref)?.ref
    expect(ref).toMatchObject({ kind: 'page', pageId: copiedChild.id })
    const shallow = duplicateStoredPage({ workspaceId: WS, pageId: rootId, actorId: 'me' }, db)
    expect(shallow.ok && shallow.copied).toBe(1)
    if (shallow.ok)
      expect(listStoredPages(WS, false, db).some((p) => p.parentId === shallow.pageId)).toBe(false)
  })

  it('refuses a missing page, another workspace and a bad target without leaving pages', () => {
    const count = () => listStoredPages(WS, false, db).length
    const n = count()
    expect(duplicateStoredPage({ workspaceId: WS, pageId: 'nope', actorId: 'me' }, db)).toEqual({
      ok: false,
      problem: 'not-found',
    })
    expect(duplicateStoredPage({ workspaceId: OTHER, pageId: rootId, actorId: 'me' }, db)).toEqual({
      ok: false,
      problem: 'not-found',
    })
    expect(
      duplicateStoredPage(
        { workspaceId: WS, pageId: rootId, actorId: 'me', targetParentId: 'missing' },
        db,
      ),
    ).toEqual({ ok: false, problem: 'target-not-found' })
    expect(count()).toBe(n)
  })

  it('puts a copy under a chosen parent at the end and logs both pages', () => {
    const done = duplicateStoredPage(
      { workspaceId: WS, pageId: siblingId, actorId: 'me', targetParentId: rootId },
      db,
    )
    expect(done.ok).toBe(true)
    if (!done.ok) return
    expect(getStoredPage(done.pageId, WS, db)?.page.parentId).toBe(rootId)
    expect(getStoredPage(done.pageId, WS, db)?.page.locked).toBe(false)
    const source = listPageAudit(siblingId, {}, db).map((e) => e.detail)
    expect(source).toContain(`page.duplicated:${done.pageId}`)
    const copy = listPageAudit(done.pageId, {}, db).map((e) => e.detail)
    expect(copy).toContain(`page.duplicated-from:${siblingId}`)
  })
})
