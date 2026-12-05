import { eventBus } from '@learning-hub/core/events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { and, eq } from 'drizzle-orm'
import {
  initDb,
  workspacePageAliases,
  workspacePageBodies,
  workspacePages,
  pageWorkspaces,
  pageSnapshots,
  historyRestores,
  type LearningHubDB,
} from '../src/index'
import {
  changeStoredPageTree,
  createStoredPage,
  getStoredPage,
  restoreStoredPageVersion,
  updateStoredPage,
} from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  diffStoredPageVersions,
  exportStoredPageVersion,
  getStoredPageVersion,
  listStoredPageHistory,
  pinStoredPageVersion,
  repairStoredPageHistory,
  unpinStoredPageVersion,
} from '../src/repos/page-history'
import { invalidatePageBlocks, readPageBlocks } from '../src/repos/blocks'
import { createCommentThread, listCommentThreads } from '../src/repos/comments'

let db: LearningHubDB
/** The workspace the last fixture made. A test that needs a page but no new workspace reads it. */
let lastWorkspace = ''
const T0 = Date.UTC(2026, 0, 10, 12, 0, 0)
const MIN = 60_000
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'history-')), 'db.sqlite') })
})
afterEach(() => vi.useRealTimers())
const at = (ms: number) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(ms)
}
const versions = (pageId: string, ws: string) => listStoredPageHistory(pageId, ws, db).versions
const text = (pageId: string, ws: string, v: number) =>
  getStoredPageVersion(pageId, ws, v, db).markdown
function fixture(name: string, markdown = 'One') {
  const ws = createPageWorkspace(name, db)
  const page = createStoredPage({ workspaceId: ws.id, title: 'Title', markdown }, db)
  lastWorkspace = ws.id
  return { ws: ws.id, id: page.id }
}

it('stores the previous body as a baseline on the first save, then one version per changing save', () => {
  at(T0)
  const { ws, id } = fixture('Baseline', 'One')
  expect(versions(id, ws)).toEqual([])
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Two' }, db)
  const list = versions(id, ws)
  expect(list.map((v) => [v.version, v.reason, v.kind])).toEqual([
    [2, 'save', 'delta'],
    [1, 'baseline', 'full'],
  ])
  expect(text(id, ws, 1)).toContain('One')
  expect(text(id, ws, 2)).toContain('Two')
  expect(getStoredPageVersion(id, ws, 1, db).props.title).toBe('Title')
})

it('writes nothing for a save with unchanged content, even though every block gets a new updatedAt', () => {
  at(T0)
  const { ws, id } = fixture('Unchanged', 'Same\n\nBody')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Same\n\nBody' }, db)
  expect(versions(id, ws)).toEqual([])
  updateStoredPage(id, ws, { markdown: 'Changed' }, db)
  expect(versions(id, ws)).toHaveLength(2)
  at(T0 + 30 * MIN)
  updateStoredPage(id, ws, { markdown: 'Changed' }, db)
  expect(versions(id, ws)).toHaveLength(2)
})

it('collapses saves inside 60 seconds into one version and adds a version after that', () => {
  at(T0)
  const { ws, id } = fixture('Collapse', 'One')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Two' }, db)
  at(T0 + 10 * MIN + 30_000)
  updateStoredPage(id, ws, { markdown: 'Three' }, db)
  expect(versions(id, ws).map((v) => v.version)).toEqual([2, 1])
  expect(text(id, ws, 2)).toContain('Three')
  expect(text(id, ws, 2)).not.toContain('Two')
  at(T0 + 10 * MIN + 30_000 + MIN)
  updateStoredPage(id, ws, { markdown: 'Four' }, db)
  expect(versions(id, ws).map((v) => v.version)).toEqual([3, 2, 1])
  expect(text(id, ws, 2)).toContain('Three')
})

it('keeps full snapshots at versions 1, 50 and 100 and rebuilds all 121 versions exactly', () => {
  at(T0)
  const { ws, id } = fixture('Fixture', 'Line 0')
  for (let k = 1; k <= 120; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `Line ${k}\n\nStable paragraph ${k % 5}` }, db)
  }
  const list = versions(id, ws)
  expect(list).toHaveLength(121)
  expect(
    list
      .filter((v) => v.kind === 'full')
      .map((v) => v.version)
      .reverse(),
  ).toEqual([1, 50, 100])
  expect(text(id, ws, 1)).toContain('Line 0')
  for (let v = 2; v <= 121; v++) {
    const k = v - 1
    const md = text(id, ws, v)
    expect(md.match(/Line \d+/g)).toEqual([`Line ${k}`])
    expect(md.match(/Stable paragraph \d/g)).toEqual([`Stable paragraph ${k % 5}`])
  }
})

it('falls back to the nearest earlier readable version, with a notice, when a stored row is damaged', () => {
  at(T0)
  const { ws, id } = fixture('Damaged2', 'Line 0')
  for (let k = 1; k <= 60; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `Line ${k}` }, db)
  }
  const row = db
    .select()
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, id))
    .all()
    .find((r) => r.version === 30)!
  db.update(pageSnapshots)
    .set({ blocksJson: '[{"id":"x"}]' })
    .where(eq(pageSnapshots.id, row.id))
    .run()
  const bad = getStoredPageVersion(id, ws, 35, db)
  expect(bad.version).toBe(29)
  expect(bad.requested).toBe(35)
  expect(bad.notice).toContain('damaged')
  expect(bad.markdown).toContain('Line 28')
  const healthy = getStoredPageVersion(id, ws, 55, db)
  expect(healthy.notice).toBeUndefined()
  expect(healthy.markdown).toContain('Line 54')
  expect(getStoredPageVersion(id, ws, 10, db).notice).toBeUndefined()
  expect(versions(id, ws)).toHaveLength(61)
  at(T0 + 500 * MIN)
  updateStoredPage(id, ws, { markdown: 'After damage' }, db)
  expect(text(id, ws, 62)).toContain('After damage')
})

it('restores title, icon, cover and properties with the body, and leaves locked, parent and position alone', () => {
  at(T0)
  const ws = createPageWorkspace('Restore', db).id
  const parent = createStoredPage({ workspaceId: ws, title: 'Parent' }, db)
  const page = createStoredPage(
    { workspaceId: ws, parentId: parent.id, title: 'Original', markdown: 'First body' },
    db,
  )
  at(T0 + 10 * MIN)
  updateStoredPage(
    page.id,
    ws,
    { title: 'Original', icon: 'A', properties: { tag: 'one' }, markdown: 'First body 2' },
    db,
  )
  at(T0 + 20 * MIN)
  updateStoredPage(
    page.id,
    ws,
    { title: 'Changed', icon: 'B', properties: { tag: 'two' }, markdown: 'Second body' },
    db,
  )
  const before = db.select().from(workspacePages).where(eq(workspacePages.id, page.id)).get()!
  at(T0 + 30 * MIN)
  const result = restoreStoredPageVersion(page.id, ws, 2, db)
  expect(result.restoredVersion).toBe(2)
  expect(result.version).toBe(4)
  expect(result.blocksAdded + result.blocksReplaced + result.blocksRemoved).toBeGreaterThan(0)
  const after = getStoredPage(page.id, ws, db)
  expect(after.page.title).toBe('Original')
  expect(after.page.icon).toBe('A')
  expect(after.page.properties).toEqual({ tag: 'one' })
  expect(after.markdown).toContain('First body 2')
  expect(after.page.parentId).toBe(parent.id)
  expect(after.page.position).toBe(before.position)
  expect(after.page.locked).toBe(false)
  const list = versions(page.id, ws)
  expect(list.map((v) => [v.version, v.reason])).toEqual([
    [4, 'restore'],
    [3, 'save'],
    [2, 'save'],
    [1, 'baseline'],
  ])
  expect(text(page.id, ws, 3)).toContain('Second body')
  expect(
    db.select().from(historyRestores).where(eq(historyRestores.pageId, page.id)).all(),
  ).toMatchObject([{ fromVersion: 2, toVersion: 4 }])
})

it('keeps a body that was written outside updateStoredPage as its own version before it restores', () => {
  at(T0)
  const { ws, id } = fixture('PreRestore', 'Alpha')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Beta' }, db)
  const body = db
    .select()
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, id))
    .get()!
  const blocks = (body.blocks as { text: { t: string }[] }[]).map((b) => ({
    ...b,
    text: [{ t: 'Unsnapshotted' }],
  }))
  db.update(workspacePageBodies).set({ blocks }).where(eq(workspacePageBodies.pageId, id)).run()
  invalidatePageBlocks(db, id)
  at(T0 + 10 * MIN + 5_000)
  restoreStoredPageVersion(id, ws, 1, db)
  const list = versions(id, ws)
  expect(list.map((v) => v.reason)).toEqual(['restore', 'save', 'save', 'baseline'])
  expect(text(id, ws, 3)).toContain('Unsnapshotted')
  expect(text(id, ws, 2)).toContain('Beta')
  expect(getStoredPage(id, ws, db).markdown).toContain('Alpha')
})

it('restores a trashed page from the trash first, and a locked page refuses', () => {
  at(T0)
  const { ws, id } = fixture('Trash', 'Alpha')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Beta' }, db)
  changeStoredPageTree(id, ws, { kind: 'trash' }, db)
  expect(versions(id, ws)).toHaveLength(2)
  at(T0 + 20 * MIN)
  const r = restoreStoredPageVersion(id, ws, 1, db)
  expect(r.restoredFromTrash).toBe(true)
  const page = getStoredPage(id, ws, db)
  expect(page.page.deletedAt).toBeNull()
  expect(page.markdown).toContain('Alpha')
  updateStoredPage(id, ws, { locked: true }, db)
  at(T0 + 30 * MIN)
  expect(() => restoreStoredPageVersion(id, ws, 2, db)).toThrow('locked')
  expect(getStoredPage(id, ws, db).markdown).toContain('Alpha')
})

it('marks a comment thread as orphaned when a restore removes the block it was anchored to', () => {
  at(T0)
  // The file reaches the 20-workspace limit, so this test adds a page to the last fixture's
  // workspace rather than a workspace of its own.
  const ws = lastWorkspace
  const id = createStoredPage({ workspaceId: ws, title: 'Orphan', markdown: 'One' }, db).id
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'One\n\nTwo' }, db)
  const two = readPageBlocks(id, db)[1]
  createCommentThread(
    {
      id: 'thread-orphan',
      workspaceId: ws,
      pageId: id,
      blockId: two.id,
      startOffset: 0,
      endOffset: 3,
      quote: 'Two',
      createdBy: 'user-1',
    },
    { db, now: T0 + 15 * MIN },
  )
  at(T0 + 20 * MIN)
  restoreStoredPageVersion(id, ws, 1, db)
  expect(readPageBlocks(id, db).map((b) => b.id)).not.toContain(two.id)
  const [thread] = listCommentThreads({ pageId: id, scope: 'inline' }, { db })
  expect(thread.orphanedAt).toBe(T0 + 20 * MIN)
})

it('refuses to restore into an imported legacy note and in another workspace', () => {
  at(T0)
  const { ws, id } = fixture('Legacy', 'Alpha')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Beta' }, db)
  const other = createPageWorkspace('Other', db).id
  expect(() => listStoredPageHistory(id, other, db)).toThrow('unavailable')
  expect(() => restoreStoredPageVersion(id, other, 1, db)).toThrow()
  db.insert(workspacePageAliases)
    .values({ workspaceId: ws, alias: 'legacy-5', pageId: id, legacyNoteId: 5 })
    .run()
  expect(() => restoreStoredPageVersion(id, ws, 1, db)).toThrow('read-only')
})

it('caps pins at 20, limits names to 60 characters and lets an unpinned version be pinned again', () => {
  at(T0)
  const { ws, id } = fixture('Pins', 'v0')
  for (let k = 1; k <= 24; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `v${k}` }, db)
  }
  for (let v = 1; v <= 20; v++) pinStoredPageVersion(id, ws, v, v === 1 ? 'Start' : null, db)
  expect(() => pinStoredPageVersion(id, ws, 21, null, db)).toThrow('at most 20')
  expect(() => pinStoredPageVersion(id, ws, 1, 'x'.repeat(61), db)).toThrow('60')
  pinStoredPageVersion(id, ws, 1, 'Renamed', db)
  expect(versions(id, ws).find((v) => v.version === 1)).toMatchObject({
    pinned: true,
    name: 'Renamed',
  })
  unpinStoredPageVersion(id, ws, 2, db)
  expect(pinStoredPageVersion(id, ws, 21, ' Named ', db)).toMatchObject({
    pinned: true,
    name: 'Named',
  })
  expect(() => pinStoredPageVersion(id, ws, 999, null, db)).toThrow('does not exist')
})

it('exports a pinned version as JSON or Markdown without restoring it (HIS-027 rule 5)', () => {
  at(T0)
  const { ws, id } = fixture('Export', 'One')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Two' }, db)
  pinStoredPageVersion(id, ws, 1, 'Start', db)
  const asJson = exportStoredPageVersion(id, ws, 1, 'json', db)
  expect(asJson.format).toBe('json')
  const parsed = JSON.parse(asJson.content)
  expect(parsed.version).toBe(1)
  expect(parsed.pinned).toBe(true)
  expect(parsed.name).toBe('Start')
  expect(Array.isArray(parsed.blocks)).toBe(true)
  const asMd = exportStoredPageVersion(id, ws, 1, 'markdown', db)
  expect(asMd.format).toBe('markdown')
  expect(asMd.content).toContain('One')
  expect(asMd.content).not.toContain('Two')
  // No restore happened: the list is unchanged and the page body is still the latest save.
  expect(versions(id, ws).map((v) => v.version)).toEqual([2, 1])
  expect(text(id, ws, 2)).toContain('Two')
})

it('says when an unpinned version will be purged (HIS-027 rule 6)', () => {
  at(T0)
  const { ws, id } = fixture('Purge timing', 'One')
  for (let k = 1; k <= 3; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `v${k}` }, db)
  }
  pinStoredPageVersion(id, ws, 2, null, db)
  // Inside the age window: purged when the version crosses the workspace's age limit.
  const kept = unpinStoredPageVersion(id, ws, 2, db)
  expect(kept.pinned).toBe(false)
  expect(kept.purge.eligibleNow).toBe(false)
  expect(kept.purge.at).toBe(T0 + 2 * MIN + 90 * 86_400_000)
  // Already outside the age window: the next sweep takes it.
  at(T0 + 200 * 86_400_000)
  pinStoredPageVersion(id, ws, 2, null, db)
  const old = unpinStoredPageVersion(id, ws, 2, db)
  expect(old.purge.eligibleNow).toBe(true)
})

it('keeps at most 200 versions, keeps version 1 and pins, and every kept version still rebuilds', () => {
  at(T0)
  const { ws, id } = fixture('Retention', 'Line 0')
  for (let k = 1; k <= 230; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `Line ${k}\n\nKeeper ${k % 3}` }, db)
    if (k === 20) pinStoredPageVersion(id, ws, 21, 'Pinned early', db)
  }
  const list = versions(id, ws)
  expect(list).toHaveLength(200)
  const kept = list.map((v) => v.version)
  expect(kept).toContain(1)
  expect(kept).toContain(21)
  expect(kept).toContain(231)
  expect(Math.min(...kept.filter((v) => v > 1 && v !== 21))).toBeGreaterThan(32)
  for (const v of kept) {
    const md = text(id, ws, v)
    // Exactly the lines of that version: no stale block from a deleted neighbour may leak in.
    expect(md.match(/Line \d+/g)).toEqual([v === 1 ? 'Line 0' : `Line ${v - 1}`])
    if (v > 1) expect(md.match(/Keeper \d/g)).toEqual([`Keeper ${(v - 1) % 3}`])
    expect(getStoredPageVersion(id, ws, v, db).notice).toBeUndefined()
  }
})

it('marks versions restorable only while their chain reads back (HIS-021 rule 9)', () => {
  at(T0)
  // A second page in an existing workspace: the local workspace cap is 20 and this file's other
  // fixtures already reach it.
  const ws = db.select().from(pageWorkspaces).all()[0]!.id
  const page = createStoredPage({ workspaceId: ws, title: 'Restorable', markdown: 'Line 0' }, db)
  const id = page.id
  for (let k = 1; k <= 3; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `Line ${k}` }, db)
  }
  const flags = () =>
    listStoredPageHistory(id, ws, db).versions.map((v) => [v.version, v.restorable])
  expect(flags()).toEqual([
    [4, true],
    [3, true],
    [2, true],
    [1, true],
  ])
  // Damage version 2's payload so its checksum stops matching: it and every delta after it can no
  // longer rebuild, while the full snapshot before it still can.
  db.update(pageSnapshots)
    .set({ blocksJson: '[]' })
    .where(and(eq(pageSnapshots.pageId, id), eq(pageSnapshots.version, 2)))
    .run()
  expect(flags()).toEqual([
    [4, false],
    [3, false],
    [2, false],
    [1, true],
  ])
})

it('emits history.purged with the count and bytes when the per-save sweep purges (HIS-022)', () => {
  const events: { workspaceId: string; pageId: string; removedCount: number; cause: string }[] = []
  const off = eventBus.on('history.purged', (p) => events.push({ ...p }))
  try {
    at(T0)
    const { ws, id } = fixture('Purge event', 'Line 0')
    for (let k = 1; k <= 4; k++) {
      at(T0 + k * 2 * MIN)
      updateStoredPage(id, ws, { markdown: `Line ${k}` }, db)
    }
    // A healthy save inside the window purges nothing and emits nothing.
    expect(events).toEqual([])
    at(T0 + 100 * 86_400_000)
    updateStoredPage(id, ws, { markdown: 'Line late' }, db)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      workspaceId: ws,
      pageId: id,
      removedCount: 4,
      cause: 'sweep',
    })
  } finally {
    off()
  }
})

it('drops unpinned versions older than 90 days on the next save', () => {
  at(T0)
  const { ws, id } = fixture('Aging', 'Line 0')
  for (let k = 1; k <= 4; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `Line ${k}` }, db)
  }
  at(T0 + 100 * 86_400_000)
  updateStoredPage(id, ws, { markdown: 'Line late' }, db)
  expect(versions(id, ws).map((v) => v.version)).toEqual([6, 1])
  expect(text(id, ws, 6)).toContain('Line late')
  expect(text(id, ws, 1)).toContain('Line 0')
})

it('compares two versions, or a version with the page now, by block id', () => {
  at(T0)
  const { ws, id } = fixture('Compare', 'Keep this\n\nOld paragraph')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Keep this\n\nNew paragraph' }, db)
  const d = diffStoredPageVersions(id, ws, 1, 2, db)
  expect(d.diff.added.map((e) => e.after)).toEqual(['New paragraph'])
  expect(d.diff.removed.map((e) => e.before)).toEqual(['Old paragraph'])
  expect(d.diff.unchanged).toBe(1)
  const now = diffStoredPageVersions(id, ws, 1, null, db)
  expect(now.to).toBeNull()
  expect(now.diff.added).toHaveLength(1)
  expect(() => diffStoredPageVersions(id, ws, 1, 9, db)).toThrow('does not exist')
})

it('repairs a chain broken mid-way: the damaged span goes, the base becomes full, later reads succeed', () => {
  at(T0)
  const { ws, id } = fixture('Repair', 'Line 0')
  for (let k = 1; k <= 60; k++) {
    at(T0 + k * 2 * MIN)
    updateStoredPage(id, ws, { markdown: `Line ${k}` }, db)
  }
  const row = db
    .select()
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, id))
    .all()
    .find((r) => r.version === 30)!
  db.update(pageSnapshots)
    .set({ blocksJson: '[{"id":"x"}]' })
    .where(eq(pageSnapshots.id, row.id))
    .run()
  expect(getStoredPageVersion(id, ws, 35, db).notice).toContain('damaged')

  const result = repairStoredPageHistory(id, ws, db)
  expect(result.repaired).toBe(true)
  expect(result.baseVersion).toBe(29)
  expect(result.removedVersions).toHaveLength(20)
  expect(result.removedVersions).toContain(30)
  expect(result.removedVersions).toContain(49)

  const kept = versions(id, ws).map((v) => v.version)
  expect(kept).not.toContain(30)
  expect(kept).toContain(29)
  expect(kept).toContain(50)
  expect(kept).toContain(61)
  const base = getStoredPageVersion(id, ws, 29, db)
  expect(base.version).toBe(29)
  expect(base.notice).toBeUndefined()
  expect(base.markdown).toContain('Line 28')
  expect(getStoredPageVersion(id, ws, 50, db).notice).toBeUndefined()
  expect(getStoredPageVersion(id, ws, 61, db).notice).toBeUndefined()
  const baseRow = db
    .select()
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, id))
    .all()
    .find((r) => r.version === 29)!
  expect(baseRow.kind).toBe('full')
  // The chain is healthy afterwards: a second pass finds nothing to do.
  expect(repairStoredPageHistory(id, ws, db)).toEqual({
    repaired: false,
    baseVersion: null,
    removedVersions: [],
  })
  // And new saves keep versioning on the repaired chain.
  at(T0 + 500 * MIN)
  updateStoredPage(id, ws, { markdown: 'After repair' }, db)
  expect(text(id, ws, 62)).toContain('After repair')
})

it('refuses to repair a chain damaged from its first version', () => {
  at(T0)
  const { ws, id } = fixture('RepairNone', 'Only')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Changed' }, db)
  const first = db
    .select()
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, id))
    .all()
    .find((r) => r.version === 1)!
  db.update(pageSnapshots)
    .set({ blocksJson: 'not json' })
    .where(eq(pageSnapshots.id, first.id))
    .run()
  expect(() => repairStoredPageHistory(id, ws, db)).toThrow('cannot be repaired')
})

it('reports no repair needed for a healthy chain and still scopes to the workspace', () => {
  at(T0)
  const { ws, id } = fixture('RepairHealthy', 'One')
  at(T0 + 10 * MIN)
  updateStoredPage(id, ws, { markdown: 'Two' }, db)
  expect(repairStoredPageHistory(id, ws, db)).toEqual({
    repaired: false,
    baseVersion: null,
    removedVersions: [],
  })
  expect(() => repairStoredPageHistory(id, 'ws_elsewhere', db)).toThrow('unavailable')
})
