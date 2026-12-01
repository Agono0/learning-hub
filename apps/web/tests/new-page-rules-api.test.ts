/**
 * New page rules over the API (spec 04 PGS-122, PGS-870): the default parent is used, a child from a
 * page menu ignores it, a deleted default parent falls back to Inbox with the fallback reported, the
 * title template fills the date, two creations in one second both succeed with a suffix on the
 * second, an unknown token stays text, and the Untitled fallback follows the locale.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'newpage-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  repo: typeof import('@learning-hub/db')
}

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    repo: await import('@learning-hub/db'),
  }
})

async function workspace(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { id: workspace.id as string, scope: `workspaceId=${workspace.id}` }
}

async function page(scope: string, body: Record<string, unknown>, locale = 'en') {
  const res = await H.pages.POST(req(`pages?${scope}&locale=${locale}`, 'POST', body))
  return { status: res.status, body: await res.json() }
}

it('puts a new page under the workspace default parent', async () => {
  const { id, scope } = await workspace('DefaultParent')
  const course = H.repo.createStoredPage({ workspaceId: id, title: 'Course', markdown: '' })
  const created = await page(scope, { rules: { defaultParentId: course.id } })
  expect(created.body.page.parentId).toBe(course.id)
  expect(created.body.newPage.parentFallback).toBeNull()
})

it('gives a child from a page menu that page, whatever the default is', async () => {
  const { id, scope } = await workspace('MenuChild')
  const course = H.repo.createStoredPage({ workspaceId: id, title: 'Course', markdown: '' })
  const lesson = H.repo.createStoredPage({
    workspaceId: id,
    title: 'Lesson',
    markdown: '',
    parentId: course.id,
  })
  const created = await page(scope, {
    parentId: lesson.id,
    rules: { defaultParentId: course.id },
  })
  expect(created.body.page.parentId).toBe(lesson.id)
})

it('falls back to Inbox when the default parent was deleted, and says why', async () => {
  const { id, scope } = await workspace('DeletedParent')
  const inbox = H.repo.createStoredPage({ workspaceId: id, title: 'Inbox', markdown: '' })
  const created = await page(scope, { rules: { defaultParentId: '01JQZ0000000000000000000AA' } })
  expect(created.body.page.parentId).toBe(inbox.id)
  expect(created.body.newPage.parentFallback).toBe('deleted')
})

it('fills the title template and suffixes the second creation in the same second', async () => {
  const { scope } = await workspace('TitleTemplate')
  const rules = { titleTemplate: '{{date}} lecture' }
  const first = await page(scope, { rules })
  const second = await page(scope, { rules })
  expect(first.body.page.title).toMatch(/^\d{4}-\d{2}-\d{2} lecture$/)
  expect(second.body.page.title).toBe(`${first.body.page.title} 2`)
  expect(first.status).toBe(201)
  expect(second.status).toBe(201)
})

it('keeps an unknown token as text', async () => {
  const { scope } = await workspace('UnknownToken')
  const created = await page(scope, { rules: { titleTemplate: '{{week}} notes' } })
  expect(created.body.page.title).toBe('{{week}} notes')
})

it('uses the localized Untitled word when the title template is empty', async () => {
  const { scope } = await workspace('Untitled')
  const english = await page(scope, {})
  const arabic = await page(scope, {}, 'ar')
  expect(english.body.page.title).toBe('Untitled')
  expect(arabic.body.page.title).toBe('بلا عنوان')
})

it('returns the focus plan so the title opens selected', async () => {
  const { scope } = await workspace('Focus')
  const created = await page(scope, {})
  expect(created.body.newPage.focus).toBe('title')
  expect(created.body.newPage.selectAll).toBe(true)
  const body = await page(scope, { rules: { autofocusTitle: false } })
  expect(body.body.newPage.focus).toBe('body')
  expect(body.body.newPage.selectAll).toBe(false)
})

it('starts the page from the default template when one is set', async () => {
  const { id, scope } = await workspace('DefaultTemplate')
  const template = H.repo.saveStoredTemplate(id, {
    title: 'Lecture template',
    markdown: '## Notes',
    properties: { role: 'template' },
  })
  const created = await page(scope, { rules: { defaultTemplateId: template.pageId } })
  expect(created.body.newPage.templateId).toBe(template.pageId)
  const stored = H.repo.getStoredPage(created.body.page.id, created.body.page.workspaceId)
  expect(stored.markdown).toContain('Notes')
})
