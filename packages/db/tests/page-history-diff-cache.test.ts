/**
 * HIS-025 rules 6 and 7 at the storage layer: a stored version pair is answered from the ten-minute
 * cache, a new version drops that page's entries, and a diff against the body now is never cached.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createStoredPage, updateStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { clearStoredPageDiffCache, diffStoredPageVersions } from '../src/repos/page-history'

let db: LearningHubDB
const T0 = Date.UTC(2026, 0, 10, 12, 0, 0)
const MIN = 60_000
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'diffcache-')), 'db.sqlite') })
})
afterEach(() => vi.useRealTimers())
const at = (ms: number) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(ms)
}

/** A page with a baseline and one save, so versions 1 and 2 both exist. */
function fixture(name: string) {
  clearStoredPageDiffCache()
  at(T0)
  const ws = createPageWorkspace(name, db)
  const page = createStoredPage({ workspaceId: ws.id, title: 'Title', markdown: 'One' }, db)
  at(T0 + 10 * MIN)
  updateStoredPage(page.id, ws.id, { markdown: 'Two' }, db)
  return { ws: ws.id, id: page.id }
}

it('answers a repeated stored pair from the cache instead of recomputing it', () => {
  const { ws, id } = fixture('Diff cache hit')
  const first = diffStoredPageVersions(id, ws, 1, 2, db)
  expect(first.truncated).toBe(false)
  expect(first.summary.touched).toBe(2)
  const again = diffStoredPageVersions(id, ws, 1, 2, db)
  // The same object means the second call did not walk the two versions again.
  expect(again.diff).toBe(first.diff)
  expect(again.summary).toEqual(first.summary)
  expect(again.from).toBe(1)
  expect(again.to).toBe(2)
})

it('recomputes after a new version is written, because that page was dropped', () => {
  const { ws, id } = fixture('Diff cache invalidation')
  const before = diffStoredPageVersions(id, ws, 1, 2, db)
  at(T0 + 20 * MIN)
  updateStoredPage(id, ws, { markdown: 'Three' }, db)
  const after = diffStoredPageVersions(id, ws, 1, 2, db)
  expect(after.diff).not.toBe(before.diff)
  // Same two versions, so the counts are unchanged even though the object is new.
  expect(after.summary).toEqual(before.summary)
})

it('never caches a diff against the body now', () => {
  const { ws, id } = fixture('Diff cache now')
  const first = diffStoredPageVersions(id, ws, 1, null, db)
  const again = diffStoredPageVersions(id, ws, 1, null, db)
  expect(first.to).toBeNull()
  expect(again.diff).not.toBe(first.diff)
  expect(again.summary).toEqual(first.summary)
})

it('serves the entries a rendered diff would drop when the caller asks for the full one', () => {
  const { ws, id } = fixture('Diff cache full')
  const rendered = diffStoredPageVersions(id, ws, 1, 2, db)
  const full = diffStoredPageVersions(id, ws, 1, 2, db, { full: true })
  expect(rendered.diff.added.map((entry) => entry.after)).toEqual(['Two'])
  expect(full.diff).toEqual(rendered.diff)
  expect(full.truncated).toBe(false)
  expect(full.summary).toEqual(rendered.summary)
})
