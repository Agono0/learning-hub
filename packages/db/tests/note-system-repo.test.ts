import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, noteTagIndex, type LearningHubDB } from '../src/index'
import {
  changeStoredPageTree,
  createStoredPage,
  getStoredPage,
  listStoredPages,
  updateStoredPage,
} from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  deletePropertyDef,
  getPeriodicTemplate,
  getWeekStart,
  listPagesByTag,
  listPeriodicStoredPages,
  listPropertyDefs,
  listPropertyUsage,
  listStoredTemplates,
  listTagTree,
  openPeriodicStoredPage,
  rebuildWorkspaceTags,
  renameWorkspaceTag,
  renderStoredTemplate,
  saveStoredTemplate,
  savePeriodicTemplate,
  searchStoredNotes,
  setPropertyDef,
  setWeekStart,
} from '../src/repos/note-system'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'note-system-')), 'db.sqlite') })
})
const ws = (name: string) => createPageWorkspace(name, db).id
const NOW = new Date(2026, 10, 30, 9, 5)

it('indexes inline and property tags on create and on every edit', () => {
  const w = ws('tags')
  const a = createStoredPage(
    {
      workspaceId: w,
      title: 'A',
      markdown: 'Plan #project/alpha and #idea',
      properties: { tags: ['Archive'] },
    },
    db,
  )
  const rows = () =>
    db
      .select()
      .from(noteTagIndex)
      .where(eq(noteTagIndex.pageId, a.id))
      .all()
      .map((r) => r.tag)
      .sort()
  expect(rows()).toEqual(['archive', 'idea', 'project/alpha'])
  updateStoredPage(a.id, w, { markdown: 'Now only #idea' }, db)
  expect(rows()).toEqual(['archive', 'idea'])
  updateStoredPage(a.id, w, { properties: { tags: [] } }, db)
  expect(rows()).toEqual(['idea'])
})

it('builds the tag tree from live pages only and counts nested tags', () => {
  const w = ws('tree')
  const a = createStoredPage({ workspaceId: w, title: 'A', markdown: '#project/alpha' }, db)
  createStoredPage({ workspaceId: w, title: 'B', markdown: '#project #project/beta' }, db)
  const tree = listTagTree(w, db)
  const project = tree.find((n) => n.key === 'project')!
  expect(project.total).toBe(2)
  expect(project.children.map((c) => c.key).sort()).toEqual(['project/alpha', 'project/beta'])
  changeStoredPageTree(a.id, w, { kind: 'trash' }, db)
  const after = listTagTree(w, db).find((n) => n.key === 'project')!
  expect(after.total).toBe(1)
  expect(after.children.map((c) => c.key)).toEqual(['project/beta'])
})

it('lists pages by tag with and without nested tags', () => {
  const w = ws('bytag')
  createStoredPage({ workspaceId: w, title: 'Parent', markdown: '#topic' }, db)
  createStoredPage({ workspaceId: w, title: 'Child', markdown: '#topic/sub' }, db)
  expect(
    listPagesByTag(w, '#topic', {}, db)
      .map((p) => p.title)
      .sort(),
  ).toEqual(['Child', 'Parent'])
  expect(listPagesByTag(w, 'topic', { includeNested: false }, db).map((p) => p.title)).toEqual([
    'Parent',
  ])
  expect(listPagesByTag(w, 'none', {}, db)).toEqual([])
  expect(() => listPagesByTag(w, '#', {}, db)).toThrow()
})

it('indexes pages that existed before the index on first read, and can rebuild', () => {
  const w = ws('backfill')
  const p = createStoredPage({ workspaceId: w, title: 'Old', markdown: '#legacy' }, db)
  db.delete(noteTagIndex).where(eq(noteTagIndex.pageId, p.id)).run()
  expect(rebuildWorkspaceTags(w, db)).toBe(1)
  expect(listTagTree(w, db).map((n) => n.key)).toEqual(['legacy'])
})

it('keeps tags in other workspaces apart', () => {
  const a = ws('iso-a')
  const b = ws('iso-b')
  createStoredPage({ workspaceId: a, title: 'A', markdown: '#only-a' }, db)
  expect(listTagTree(b, db)).toEqual([])
  expect(listPagesByTag(b, 'only-a', {}, db)).toEqual([])
})

it('declares, changes and removes property types', () => {
  const w = ws('defs')
  expect(setPropertyDef(w, ' Rating ', 'number', db)).toEqual({ name: 'Rating', type: 'number' })
  setPropertyDef(w, 'rating', 'text', db)
  expect(listPropertyDefs(w, db)).toEqual([{ name: 'rating', type: 'text' }])
  expect(() => setPropertyDef(w, 'daily', 'text', db)).toThrow()
  expect(() => setPropertyDef(w, 'x', 'select', db)).toThrow()
  expect(deletePropertyDef(w, 'RATING', db)).toBe(true)
  expect(deletePropertyDef(w, 'rating', db)).toBe(false)
  expect(listPropertyDefs(w, db)).toEqual([])
  expect(listPropertyDefs(ws('other'), db)).toEqual([])
})

it('summarizes property usage with declared types', () => {
  const w = ws('usage')
  setPropertyDef(w, 'code', 'number', db)
  createStoredPage({ workspaceId: w, title: 'A', properties: { Status: 'a', code: '7' } }, db)
  createStoredPage({ workspaceId: w, title: 'B', properties: { status: 'b' } }, db)
  const usage = listPropertyUsage(w, db)
  expect(usage.find((u) => u.name.toLowerCase() === 'status')).toMatchObject({
    count: 2,
    types: ['text'],
  })
  expect(usage.find((u) => u.name === 'code')).toMatchObject({ count: 1, types: ['number'] })
})

it('searches by words, tags and properties together', () => {
  const w = ws('search')
  setPropertyDef(w, 'rating', 'number', db)
  createStoredPage(
    {
      workspaceId: w,
      title: 'Roadmap',
      markdown: 'Budget talk #project/alpha',
      properties: { rating: 5, status: 'open' },
    },
    db,
  )
  createStoredPage(
    {
      workspaceId: w,
      title: 'Reading',
      markdown: 'A book #reading',
      properties: { rating: 2, status: 'done' },
    },
    db,
  )
  const ids = (q: string) => searchStoredNotes(w, q, {}, db).hits.map((h) => h.title)
  expect(ids('budget')).toEqual(['Roadmap'])
  expect(ids('#project')).toEqual(['Roadmap'])
  expect(ids('[rating>3]')).toEqual(['Roadmap'])
  expect(ids('[status:done] #reading')).toEqual(['Reading'])
  expect(ids('-#project').sort()).toEqual(['Reading'])
  expect(ids('title:read book')).toEqual(['Reading'])
  expect(ids('')).toHaveLength(2)
  expect(searchStoredNotes(w, 'budget', {}, db).truncated).toBe(false)
})

it('does not search trashed pages or templates', () => {
  const w = ws('search-hidden')
  const gone = createStoredPage({ workspaceId: w, title: 'Gone', markdown: 'needle #t' }, db)
  saveStoredTemplate(w, { title: 'Tpl', markdown: 'needle' }, db)
  changeStoredPageTree(gone.id, w, { kind: 'trash' }, db)
  expect(searchStoredNotes(w, 'needle', {}, db).hits).toEqual([])
  expect(searchStoredNotes(w, '#t', {}, db).hits).toEqual([])
})

it('saves, lists, renders and edits templates', () => {
  const w = ws('tpl')
  const saved = saveStoredTemplate(
    w,
    {
      title: 'Meeting',
      markdown: '# {{title}}\n{{date:YYYY-MM-DD}} {{weekday}}\n{{cursor}}',
      properties: { tags: ['meeting'] },
    },
    db,
  )
  expect(saved.created).toBe(true)
  const list = listStoredTemplates(w, '', db)
  expect(list.map((t) => t.title)).toEqual(['Meeting'])
  expect(list[0].variables).toEqual(expect.arrayContaining(['title', 'date', 'weekday', 'cursor']))
  const r = renderStoredTemplate(
    w,
    saved.pageId,
    { date: '2026-11-30', now: NOW, locale: 'en', title: 'Sync' },
    db,
  )
  expect(r.text).toContain('# Sync')
  expect(r.text).toContain('2026-11-30 Monday')
  expect(r.cursor).not.toBeNull()
  expect(r.properties).toEqual({ tags: ['meeting'] })
  const again = saveStoredTemplate(w, { id: saved.pageId, title: 'Meeting 2', markdown: 'x' }, db)
  expect(again).toEqual({ pageId: saved.pageId, created: false })
  expect(listStoredTemplates(w, 'meeting 2', db)).toHaveLength(1)
  expect(listStoredTemplates(w, 'zzz', db)).toEqual([])
})

it('refuses to render or edit a page that is not a template', () => {
  const w = ws('tpl-bad')
  const page = createStoredPage({ workspaceId: w, title: 'Doc' }, db)
  expect(() =>
    renderStoredTemplate(w, page.id, { date: '2026-11-30', now: NOW, title: 'x' }, db),
  ).toThrow()
  expect(() => saveStoredTemplate(w, { id: page.id, title: 'x', markdown: '' }, db)).toThrow()
  expect(() => saveStoredTemplate(w, { title: '  ', markdown: '' }, db)).toThrow()
  expect(() => saveStoredTemplate(w, { title: 'x', markdown: 'y'.repeat(500_001) }, db)).toThrow()
})

it('opens a periodic note once, from the kind template, and restores a trashed one', () => {
  const w = ws('periodic')
  savePeriodicTemplate(
    w,
    'weekly',
    '# Week {{week}}\n[[{{previous}}]] [[{{next}}]]\n{{periodStart}} to {{periodEnd}}',
    db,
  )
  const first = openPeriodicStoredPage(w, 'weekly', '2026-W49', { now: NOW, locale: 'en' }, db)
  expect(first).toMatchObject({ created: true, restored: false, kind: 'weekly', key: '2026-W49' })
  expect(first.page.title).toBe('2026-W49')
  expect(first.page.properties).toMatchObject({
    period: 'weekly',
    periodKey: '2026-W49',
    periodStart: '2026-11-30',
  })
  const body = getStoredPage(first.page.id, w, db).markdown
  expect(body).toContain('2026-W48')
  expect(body).toContain('2026-W50')
  expect(body).toContain('2026-11-30 to 2026-12-06')
  const second = openPeriodicStoredPage(w, 'weekly', '2026-W49', { now: NOW }, db)
  expect(second).toMatchObject({ created: false, restored: false })
  expect(second.page.id).toBe(first.page.id)
  changeStoredPageTree(first.page.id, w, { kind: 'trash' }, db)
  const third = openPeriodicStoredPage(w, 'weekly', '2026-W49', { now: NOW }, db)
  expect(third).toMatchObject({ created: false, restored: true })
  expect(third.page.id).toBe(first.page.id)
  expect(
    listStoredPages(w, false, db).filter((p) => p.properties.periodKey === '2026-W49'),
  ).toHaveLength(1)
})

it('creates empty monthly, quarterly and yearly notes when no template exists', () => {
  const w = ws('periodic-empty')
  for (const [kind, key] of [
    ['monthly', '2026-11'],
    ['quarterly', '2026-Q4'],
    ['yearly', '2026'],
  ] as const) {
    const r = openPeriodicStoredPage(w, kind, key, { now: NOW }, db)
    expect(r.created).toBe(true)
    expect(getStoredPage(r.page.id, w, db).markdown).toBe('')
  }
  expect(listPeriodicStoredPages(w, 'monthly', 60, db).map((p) => p.title)).toEqual(['2026-11'])
  expect(getPeriodicTemplate(w, 'yearly', db)).toBeNull()
})

it('refuses unknown kinds and bad keys', () => {
  const w = ws('periodic-bad')
  expect(() => openPeriodicStoredPage(w, 'daily', '2026-11-30', {}, db)).toThrow()
  expect(() => openPeriodicStoredPage(w, 'weekly', '2026-W60', {}, db)).toThrow()
  expect(() => listPeriodicStoredPages(w, 'hourly', 5, db)).toThrow()
  expect(() => savePeriodicTemplate(w, 'x', '', db)).toThrow()
})

it('edits an existing periodic template and reports its variables', () => {
  const w = ws('periodic-tpl')
  expect(savePeriodicTemplate(w, 'monthly', '{{monthName}}', db).created).toBe(true)
  expect(savePeriodicTemplate(w, 'monthly', '{{month}} {{year}}', db).created).toBe(false)
  expect(getPeriodicTemplate(w, 'monthly', db)?.variables).toEqual(
    expect.arrayContaining(['month', 'year']),
  )
})

it('uses the workspace week start for weekly keys', () => {
  const w = ws('weekstart')
  expect(getWeekStart(w, db)).toBe('monday')
  expect(setWeekStart(w, 'saturday', db)).toBe('saturday')
  expect(getWeekStart(w, db)).toBe('saturday')
  expect(() => setWeekStart(w, 'friday', db)).toThrow()
  const r = openPeriodicStoredPage(w, 'weekly', '2026-W49', { now: NOW }, db)
  const start = String(r.page.properties.periodStart)
  expect(new Date(start + 'T00:00:00Z').getUTCDay()).toBe(6)
  // Setting the week start must not drop the tag index marker of a workspace that had one.
  createStoredPage({ workspaceId: w, title: 'T', markdown: '#kept' }, db)
  expect(listTagTree(w, db).map((n) => n.key)).toEqual(['kept'])
})

it('renames and merges tags across text and the tags property, skipping locked pages', () => {
  const w = ws('rename')
  const a = createStoredPage(
    {
      workspaceId: w,
      title: 'A',
      markdown: 'Plan #work/alpha and #work',
      properties: { tags: ['work/beta', 'keep'] },
    },
    db,
  )
  const b = createStoredPage({ workspaceId: w, title: 'B', markdown: 'Only #keep here' }, db)
  const c = createStoredPage({ workspaceId: w, title: 'C', markdown: 'Locked #work' }, db)
  updateStoredPage(c.id, w, { locked: true }, db)

  const r = renameWorkspaceTag(w, 'work', 'job', db)
  expect(r.pages).toBe(1)
  expect(r.locked).toBe(1)
  expect(r.tags).toBe(3)

  const after = getStoredPage(a.id, w, db)
  expect(after.markdown).toContain('#job/alpha')
  expect(after.markdown).toContain('#job')
  expect(after.markdown).not.toContain('#work')
  expect(after.page.properties.tags).toEqual(['job/beta', 'keep'])
  // The index follows the rename, the untouched and the locked pages keep their tags.
  expect(listPagesByTag(w, 'job', { includeNested: true }, db).map((p) => p.id)).toEqual([a.id])
  expect(listPagesByTag(w, 'work', { includeNested: true }, db).map((p) => p.id)).toEqual([c.id])
  expect(getStoredPage(b.id, w, db).markdown).toContain('#keep')

  // Renaming onto an existing tag merges, and bad names are refused.
  renameWorkspaceTag(w, 'job/beta', 'keep', db)
  expect(getStoredPage(a.id, w, db).page.properties.tags).toEqual(['keep'])
  expect(() => renameWorkspaceTag(w, 'keep', 'keep', db)).toThrow()
  expect(() => renameWorkspaceTag(w, 'keep', '123', db)).toThrow()
  expect(() => renameWorkspaceTag(w, '', 'x', db)).toThrow()
})
