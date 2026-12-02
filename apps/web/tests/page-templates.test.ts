/**
 * Page templates (spec 04 PGS-006): saving from a page, listing, creating a page from a template with
 * its variables filled, refusing a missing required value, and refusing a template that is really a
 * workspace.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'templates-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  templates: typeof import('@/server/handlers/templates/route')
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
    templates: await import('@/server/handlers/templates/route'),
    repo: await import('@learning-hub/db'),
  }
})

async function workspace(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { id: workspace.id as string, scope: `workspaceId=${workspace.id}` }
}

it('saves a template from a page and lists it', async () => {
  const { id, scope } = await workspace('Templates')
  const created = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Lecture note' }))
  ).json()
  const saved = await (
    await H.templates.POST(
      req(`templates?${scope}`, 'POST', {
        action: 'save-from-page',
        pageId: created.page.id,
        title: 'Lecture note',
      }),
    )
  ).json()
  expect(saved.template.title).toBe('Lecture note')
  const list = await (await H.templates.GET(req(`templates?${scope}`))).json()
  expect(list.templates).toHaveLength(1)
  expect(list.templates[0].workspaceId).toBe(id)
})

it('creates a page from a template with its variables filled', async () => {
  const { scope } = await workspace('FromTemplate')
  const saved = await (
    await H.templates.POST(
      req(`templates?${scope}`, 'POST', {
        action: 'save',
        title: 'Weekly review',
        body: 'Week of {{week}}: {{summary}}',
        variables: [
          { name: 'week', type: 'date', required: true },
          { name: 'summary', type: 'text' },
        ],
      }),
    )
  ).json()
  const made = await (
    await H.templates.POST(
      req(`templates?${scope}`, 'POST', {
        action: 'create-page',
        templateId: saved.template.id,
        values: { week: '2026-11-30' },
      }),
    )
  ).json()
  expect(made.page.title).toBe('Weekly review')
  expect(made.unfilled).toEqual(['summary'])
})

it('refuses a create when a required variable has no value', async () => {
  const { scope } = await workspace('Required')
  const saved = await (
    await H.templates.POST(
      req(`templates?${scope}`, 'POST', {
        action: 'save',
        title: 'Exam plan',
        body: 'Exam: {{exam}}',
        variables: [{ name: 'exam', type: 'text', required: true }],
      }),
    )
  ).json()
  const res = await H.templates.POST(
    req(`templates?${scope}`, 'POST', {
      action: 'create-page',
      templateId: saved.template.id,
      values: {},
    }),
  )
  expect(res.status).toBe(400)
})

it('refuses a page with more than 200 descendants as a template', async () => {
  const { id, scope } = await workspace('TooLarge')
  const parent = H.repo.createStoredPage({ workspaceId: id, title: 'Root', markdown: 'root' })
  // Wide rather than deep: the page tree has a depth limit, and a template rule counts descendants.
  for (let i = 0; i < 201; i += 1) {
    H.repo.createStoredPage({
      workspaceId: id,
      title: `Child ${i}`,
      markdown: 'x',
      parentId: parent.id,
    })
  }
  const res = await H.templates.POST(
    req(`templates?${scope}`, 'POST', {
      action: 'save-from-page',
      pageId: parent.id,
      title: 'Root',
    }),
  )
  expect(res.status).toBe(400)
})

it('drops a stored variable whose type the form cannot render', async () => {
  const { id, scope } = await workspace('BadVariable')
  // A row written by an older version, or by hand, must not hand the form a type it cannot draw.
  H.repo
    .getDb()
    .insert(H.repo.pageTemplates)
    .values({
      id: 'tpl-bad-variable',
      workspaceId: id,
      title: 'Legacy',
      category: 'personal',
      body: 'Hello {{name}}',
      variables: [
        { name: 'name', type: 'text', prompt: 'Name' },
        { name: 'when', type: 'timestamp', prompt: 'When' },
      ],
      version: 1,
      builtIn: false,
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  const list = await (await H.templates.GET(req(`templates?${scope}`))).json()
  expect(list.templates[0].variables).toEqual([{ name: 'name', type: 'text', prompt: 'Name' }])
})

it('deletes a template', async () => {
  const { scope } = await workspace('Delete')
  const saved = await (
    await H.templates.POST(
      req(`templates?${scope}`, 'POST', { action: 'save', title: 'Gone', body: 'x' }),
    )
  ).json()
  const res = await H.templates.DELETE(req(`templates?${scope}&id=${saved.template.id}`, 'DELETE'))
  expect(res.status).toBe(200)
  const list = await (await H.templates.GET(req(`templates?${scope}`))).json()
  expect(list.templates).toHaveLength(0)
})
