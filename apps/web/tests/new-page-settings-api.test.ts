/**
 * The stored new page rules (spec 04 PGS-122, PGS-870): the section reads and writes them, a parent
 * or template that cannot apply is refused instead of stored, and a page created afterwards follows
 * the stored rules without the client passing them.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'newsettings-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  settings: typeof import('@/server/handlers/pages/new-settings/route')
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
    settings: await import('@/server/handlers/pages/new-settings/route'),
    repo: await import('@learning-hub/db'),
  }
})

async function workspace(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { id: workspace.id as string, scope: `workspaceId=${workspace.id}` }
}

it('reads the defaults and offers the pages and templates to pick from', async () => {
  const { id, scope } = await workspace('Defaults')
  H.repo.createStoredPage({ workspaceId: id, title: 'Course', markdown: '' })
  H.repo.saveStoredTemplate(id, { title: 'Lecture', markdown: '## x', properties: {} })
  const body = await (await H.settings.GET(req(`pages/new-settings?${scope}`))).json()
  expect(body.settings).toEqual({
    defaultParentId: null,
    titleTemplate: '',
    defaultTemplateId: null,
    autofocusTitle: true,
    autoCards: null,
  })
  expect(body.parents.map((page: { title: string }) => page.title)).toContain('Course')
  expect(body.templates.map((template: { title: string }) => template.title)).toEqual(['Lecture'])
})

it('stores what it is given and reads it back', async () => {
  const { id, scope } = await workspace('Store')
  const course = H.repo.createStoredPage({ workspaceId: id, title: 'Course', markdown: '' })
  const res = await H.settings.PUT(
    req(`pages/new-settings?${scope}`, 'PUT', {
      defaultParentId: course.id,
      titleTemplate: '{{date}} lecture',
      autofocusTitle: false,
      autoCards: true,
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.settings).toEqual({
    defaultParentId: course.id,
    titleTemplate: '{{date}} lecture',
    defaultTemplateId: null,
    autofocusTitle: false,
    autoCards: true,
  })
  const again = await (await H.settings.GET(req(`pages/new-settings?${scope}`))).json()
  expect(again.settings.defaultParentId).toBe(course.id)
})

it('refuses a parent that is not in the workspace and a page that is not a template', async () => {
  const { id, scope } = await workspace('Refuse')
  const page = H.repo.createStoredPage({ workspaceId: id, title: 'Just a page', markdown: '' })
  const missing = await H.settings.PUT(
    req(`pages/new-settings?${scope}`, 'PUT', { defaultParentId: '01JQZ0000000000000000000AA' }),
  )
  expect(missing.status).toBe(404)
  const notTemplate = await H.settings.PUT(
    req(`pages/new-settings?${scope}`, 'PUT', { defaultTemplateId: page.id }),
  )
  expect(notTemplate.status).toBe(400)
})

it('creates the next page from the stored rules without the client passing them', async () => {
  const { id, scope } = await workspace('Applied')
  const course = H.repo.createStoredPage({ workspaceId: id, title: 'Course', markdown: '' })
  await H.settings.PUT(
    req(`pages/new-settings?${scope}`, 'PUT', {
      defaultParentId: course.id,
      titleTemplate: '{{date}} lecture',
    }),
  )
  const res = await H.pages.POST(req(`pages?${scope}`, 'POST', {}))
  const body = await res.json()
  expect(body.page.parentId).toBe(course.id)
  expect(body.page.title).toMatch(/^\d{4}-\d{2}-\d{2} lecture$/)
})
