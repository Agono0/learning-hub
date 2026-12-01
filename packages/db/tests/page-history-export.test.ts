/**
 * HIS-021 rule 9 and HIS-027 rule 5 at the storage layer: the list says which versions still read,
 * and a version can be exported as JSON or Markdown without restoring it or writing anything.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, pageSnapshots, type LearningHubDB } from '../src/index'
import { createStoredPage, updateStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { exportStoredPageVersion, listStoredPageHistory } from '../src/repos/page-history'

let db: LearningHubDB
const T0 = Date.UTC(2026, 0, 10, 12, 0, 0)
const MIN = 60_000
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'histexport-')), 'db.sqlite') })
})
afterEach(() => vi.useRealTimers())
const at = (ms: number) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(ms)
}

function fixture(name: string, markdown = 'One') {
  at(T0)
  const ws = createPageWorkspace(name, db)
  const page = createStoredPage({ workspaceId: ws.id, title: 'Sprint Notes', markdown }, db)
  at(T0 + 10 * MIN)
  updateStoredPage(page.id, ws.id, { markdown: 'Two' }, db)
  return { ws: ws.id, id: page.id }
}

it('says every listed version can be restored while its snapshot reads', () => {
  const { ws, id } = fixture('Export readable')
  const listed = listStoredPageHistory(id, ws, db).versions
  expect(listed.map((v) => v.version)).toEqual([2, 1])
  expect(listed.every((v) => v.restorable)).toBe(true)
})

it('marks the damaged version as not restorable and leaves the others alone', () => {
  const { ws, id } = fixture('Export damaged')
  at(T0 + 20 * MIN)
  updateStoredPage(id, ws, { markdown: 'Three' }, db)
  const row = db
    .select()
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, id))
    .all()
    .find((r) => r.version === 2)!
  db.update(pageSnapshots)
    .set({ blocksJson: '[{"id":"x"}]' })
    .where(eq(pageSnapshots.id, row.id))
    .run()
  const listed = listStoredPageHistory(id, ws, db).versions
  const byVersion = new Map(listed.map((v) => [v.version, v.restorable]))
  // The damaged row cannot be read, and neither can the delta that was built on it.
  expect(byVersion.get(2)).toBe(false)
  expect(byVersion.get(3)).toBe(false)
  // The baseline before the damage still reads, so the list keeps working.
  expect(byVersion.get(1)).toBe(true)
})

it('exports a version as JSON without restoring it or writing a new version', () => {
  const { ws, id } = fixture('Export json')
  const before = listStoredPageHistory(id, ws, db).versions.length
  const file = exportStoredPageVersion(id, ws, 1, 'json', db)
  expect(file.filename).toBe('sprint-notes-v1.json')
  expect(file.contentType).toContain('application/json')
  const parsed = JSON.parse(file.body)
  expect(parsed.page).toEqual({ id, title: 'Sprint Notes' })
  expect(parsed.version.number).toBe(1)
  expect(parsed.markdown).toContain('One')
  expect(parsed.blocks.length).toBeGreaterThan(0)
  expect(listStoredPageHistory(id, ws, db).versions).toHaveLength(before)
})

it('exports a version as Markdown', () => {
  const { ws, id } = fixture('Export markdown')
  const file = exportStoredPageVersion(id, ws, 2, 'markdown', db)
  expect(file.filename).toBe('sprint-notes-v2.md')
  expect(file.contentType).toContain('text/markdown')
  expect(file.body).toContain('Two')
})
