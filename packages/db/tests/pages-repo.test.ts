import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  initDb,
  type LearningHubDB,
  workspacePages,
  workspacePageBodies,
  pageSnapshots,
} from '../src/index'
import {
  createStoredPage,
  getStoredPage,
  changeStoredPageTree,
  updateStoredPage,
  listStoredPages,
  searchStoredPages,
} from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pages-')), 'db.sqlite') })
})
it('persists metadata and block Markdown without changing other workspace lists', () => {
  const w = createPageWorkspace('One', db),
    other = createPageWorkspace('Two', db)
  const page = createStoredPage(
    { workspaceId: w.id, title: 'العنوان', markdown: '# Heading\n\nBody' },
    db,
  )
  expect(getStoredPage(page.id, w.id, db).markdown).toContain('Heading')
  expect(getStoredPage(page.id, w.id, db).page.title).toBe('العنوان')
  expect(listStoredPages(other.id, false, db)).toEqual([])
  expect(() => getStoredPage(page.id, other.id, db)).toThrow('unavailable')
  updateStoredPage(page.id, w.id, { markdown: 'Changed', title: 'New' }, db)
  expect(getStoredPage(page.id, w.id, db).markdown).toContain('Changed')
})
it('moves, rejects cycles and restores operation-scoped subtrees transactionally', () => {
  const w = createPageWorkspace('Tree', db)
  const root = createStoredPage({ workspaceId: w.id, title: 'Root' }, db)
  const child = createStoredPage({ workspaceId: w.id, parentId: root.id, title: 'Child' }, db)
  expect(() =>
    changeStoredPageTree(root.id, w.id, { kind: 'move', parentId: child.id }, db),
  ).toThrow('subtree')
  changeStoredPageTree(child.id, w.id, { kind: 'trash' }, db)
  changeStoredPageTree(root.id, w.id, { kind: 'trash' }, db)
  changeStoredPageTree(root.id, w.id, { kind: 'restore' }, db)
  expect(getStoredPage(root.id, w.id, db).page.deletedAt).toBeNull()
  expect(getStoredPage(child.id, w.id, db).page.deletedAt).not.toBeNull()
})
it('keeps metadata available when body storage is missing', () => {
  const w = createPageWorkspace('Metadata', db),
    p = createStoredPage({ workspaceId: w.id, title: 'Still here' }, db)
  db.delete(workspacePageBodies).where(eq(workspacePageBodies.pageId, p.id)).run()
  const detail = getStoredPage(p.id, w.id, db)
  expect(detail.page.title).toBe('Still here')
  expect(detail.bodyError).toBeTruthy()
  expect(db.select().from(workspacePages).where(eq(workspacePages.id, p.id)).get()).toBeDefined()
})

it('rejects a locked body write even when paired with an unlock', () => {
  const w = createPageWorkspace('Locked body', db)
  const p = createStoredPage({ workspaceId: w.id, markdown: 'Original' }, db)
  updateStoredPage(p.id, w.id, { locked: true }, db)
  expect(() => updateStoredPage(p.id, w.id, { locked: false, markdown: 'Bypass' }, db)).toThrow()
  expect(getStoredPage(p.id, w.id, db).page.locked).toBe(true)
  expect(getStoredPage(p.id, w.id, db).markdown).toContain('Original')
  updateStoredPage(p.id, w.id, { locked: false }, db)
  updateStoredPage(p.id, w.id, { markdown: 'Allowed' }, db)
  expect(getStoredPage(p.id, w.id, db).markdown).toContain('Allowed')
})

it('title search is scoped, Unicode-aware, bounded and excludes trash', () => {
  const w = createPageWorkspace('Search', db),
    other = createPageWorkspace('Other search', db)
  const p = createStoredPage({ workspaceId: w.id, title: 'دراسة أحمد' }, db)
  createStoredPage({ workspaceId: other.id, title: 'دراسة أحمد' }, db)
  expect(searchStoredPages(w.id, 'أحمد', db).map((p) => p.id)).toEqual([p.id])
  changeStoredPageTree(p.id, w.id, { kind: 'trash' }, db)
  expect(searchStoredPages(w.id, 'أحمد', db)).toEqual([])
  expect(() => searchStoredPages(w.id, 'x'.repeat(4097), db)).toThrow('4096')
})
it('keeps one history version per changing save, none for an unchanged one, and a baseline first', () => {
  const w = createPageWorkspace('History hook', db),
    p = createStoredPage({ workspaceId: w.id, title: 'H', markdown: 'Before' }, db)
  const count = () => db.select().from(pageSnapshots).where(eq(pageSnapshots.pageId, p.id)).all()
  expect(count()).toHaveLength(0)
  updateStoredPage(p.id, w.id, { title: 'No body change' }, db)
  expect(count()).toHaveLength(0)
  updateStoredPage(p.id, w.id, { markdown: 'Before' }, db)
  expect(count()).toHaveLength(0)
  updateStoredPage(p.id, w.id, { markdown: 'After' }, db)
  expect(count().map((r) => [r.version, r.reason])).toEqual([
    [1, 'baseline'],
    [2, 'save'],
  ])
  updateStoredPage(p.id, w.id, { markdown: 'After' }, db)
  expect(count()).toHaveLength(2)
})
it('records the creator as page owner and leaves a page with no creator workspace-owned', () => {
  const w = createPageWorkspace('Ownership', db)
  const owned = createStoredPage(
    { workspaceId: w.id, title: 'Mine', ownerPrincipalId: 'user-1' },
    db,
  )
  const shared = createStoredPage({ workspaceId: w.id, title: 'Ours' }, db)
  const ownerOf = (id: string) =>
    db
      .select()
      .from(workspacePages)
      .all()
      .find((row) => row.id === id)?.ownerPrincipalId ?? null
  expect(ownerOf(owned.id)).toBe('user-1')
  // NULL means the workspace owns the page, not that its owner is unknown.
  expect(ownerOf(shared.id)).toBeNull()
  // Editing a page never takes its owner away.
  updateStoredPage(owned.id, w.id, { title: 'Mine, renamed' }, db)
  expect(ownerOf(owned.id)).toBe('user-1')
})
