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
import { workspacePageBodies } from '../src/schema'
import { bumpEpoch, currentEpoch } from '../src/repos/workspace-vault-epochs'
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

/**
 * The trigger, not the writer (#7990).
 *
 * `duplicateStoredPage` inserts the copy's body with `{ pageId, blocks, updatedAt }` and no
 * `vault_epoch` (`page-duplicate.ts:135`), so the column can only be filled by
 * `workspace_page_bodies_vault_epoch_ins`. If that trigger is dropped, the copy comes back with
 * whatever the column defaults to and this fails. A test through a writer that states the epoch
 * itself - `blocks.ts` does - would pass either way, which is why this one exists.
 *
 * The column defaults to 1, so the assertion that carries the proof is the second one: after the
 * bump, a copy with no trigger reads 1 and a copy with one reads the new epoch.
 */
describe('a duplicated body is stamped by the trigger (#7990)', () => {
  const bodyEpoch = (db: LearningHubDB, pageId: string): number | undefined =>
    db
      .select({ epoch: workspacePageBodies.vaultEpoch })
      .from(workspacePageBodies)
      .where(eq(workspacePageBodies.pageId, pageId))
      .get()?.epoch

  it('carries the epoch in force when it is written, and moves when the epoch does', async () => {
    const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-dup-epoch-')), 'e.db') })
    db.insert(pageWorkspaces).values({ id: WS, name: 'Epoch', createdAt: 1 }).run()
    const source = createStoredPage({ workspaceId: WS, title: 'Source', markdown: 'one' }, db)

    const epochAtFirst = currentEpoch(WS, { db })
    const first = duplicateStoredPage({ workspaceId: WS, pageId: source.id, actorId: 'me' }, db)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(bodyEpoch(db, first.pageId)).toBe(epochAtFirst)

    const bumped = bumpEpoch(
      { workspaceId: WS, actorId: 'me', reason: 'rotation', at: new Date().toISOString() },
      { db },
    )
    expect(bumped.epoch).toBeGreaterThan(epochAtFirst)

    // A different source for the second copy, so the test is about the stamp and not about whether a
    // page may be duplicated twice under the same name.
    const later = createStoredPage({ workspaceId: WS, title: 'Later', markdown: 'two' }, db)
    const second = duplicateStoredPage({ workspaceId: WS, pageId: later.id, actorId: 'me' }, db)
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(bodyEpoch(db, second.pageId)).toBe(bumped.epoch)

    // The copy written before the bump keeps the epoch it was written under.
    expect(bodyEpoch(db, first.pageId)).toBe(epochAtFirst)
  })
})
