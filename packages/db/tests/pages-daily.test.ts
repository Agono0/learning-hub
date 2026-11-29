import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { changeStoredPageTree, getStoredPage, listStoredPages } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { getDailyTemplate, openDailyStoredPage, saveDailyTemplate } from '../src/repos/daily-notes'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'daily-')), 'db.sqlite') })
})
const now = new Date(2026, 10, 29, 7, 5)

it('creates an empty note, then returns the same one on the next open', () => {
  const w = createPageWorkspace('Empty', db)
  const first = openDailyStoredPage(w.id, '2026-11-29', { now }, db)
  expect(first).toMatchObject({ created: true, restored: false })
  expect(first.page.title).toBe('2026-11-29')
  expect(first.page.properties).toEqual({ daily: '2026-11-29' })
  const second = openDailyStoredPage(w.id, '2026-11-29', { now }, db)
  expect(second).toMatchObject({ created: false, restored: false })
  expect(second.page.id).toBe(first.page.id)
  expect(listStoredPages(w.id, false, db)).toHaveLength(1)
})

it('fills the template with the four variables at creation and never rewrites an existing note', () => {
  const w = createPageWorkspace('Template', db)
  expect(getDailyTemplate(w.id, db)).toBeNull()
  const saved = saveDailyTemplate(w.id, '# {{weekday}} {{date}}\n\nOpened {{time}} {{mood}}', db)
  expect(saved.created).toBe(true)
  const opened = openDailyStoredPage(w.id, '2026-11-29', { now }, db)
  const md = getStoredPage(opened.page.id, w.id, db).markdown
  expect(md).toContain('Sunday 2026-11-29')
  expect(md).toMatch(/Opened 07:05 \\?\[mood\\?\]/)
  saveDailyTemplate(w.id, 'Changed {{date}}', db)
  expect(getDailyTemplate(w.id, db)?.markdown).toContain('Changed')
  expect(
    getStoredPage(openDailyStoredPage(w.id, '2026-11-29', { now }, db).page.id, w.id, db).markdown,
  ).toContain('Sunday')
  const other = openDailyStoredPage(w.id, '2026-11-30', { now, locale: 'ar' }, db)
  expect(getStoredPage(other.page.id, w.id, db).markdown).toContain('Changed 2026-11-30')
  // Template editing keeps one template page, and the template is not a daily note.
  expect(saveDailyTemplate(w.id, 'Again', db)).toMatchObject({
    pageId: saved.pageId,
    created: false,
  })
})

it('restores a trashed daily note with its body instead of creating a second one', () => {
  const w = createPageWorkspace('Trash', db)
  const first = openDailyStoredPage(w.id, '2026-11-29', { now }, db)
  changeStoredPageTree(first.page.id, w.id, { kind: 'trash' }, db)
  expect(listStoredPages(w.id, false, db)).toHaveLength(0)
  const again = openDailyStoredPage(w.id, '2026-11-29', { now }, db)
  expect(again).toMatchObject({ created: false, restored: true })
  expect(again.page.id).toBe(first.page.id)
  expect(again.page.deletedAt).toBeNull()
  expect(listStoredPages(w.id, true, db)).toHaveLength(1)
})

it('keeps workspaces apart and rejects a bad date', () => {
  const a = createPageWorkspace('A', db),
    b = createPageWorkspace('B', db)
  const pa = openDailyStoredPage(a.id, '2026-11-29', { now }, db).page
  const pb = openDailyStoredPage(b.id, '2026-11-29', { now }, db).page
  expect(pa.id).not.toBe(pb.id)
  expect(() => openDailyStoredPage(a.id, '2026-02-30', { now }, db)).toThrow('real date')
  expect(() => saveDailyTemplate(a.id, 'x'.repeat(500_001), db)).toThrow('size')
})
