/**
 * HIS-027 rule 5 at the storage layer: a version can be exported as JSON or Markdown
 * without restoring it and without writing anything.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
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
