import { ownerHeaders, seatOwnerIn } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'applytpl-')), 'db.sqlite')
let apply: typeof import('@/server/handlers/pages/[id]/apply-template/route')
let pages: typeof import('@/server/handlers/pages/route')
let detail: typeof import('@/server/handlers/pages/[id]/route')
let templates: typeof import('@/server/handlers/templates/route')
let workspaces: typeof import('@/server/handlers/workspaces/route')
const req = (path: string, method = 'GET', body?: unknown, anonymous = false) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...(anonymous ? { host: 'localhost', 'sec-fetch-site': 'same-origin' } : ownerHeaders()),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
beforeAll(async () => {
  apply = await import('@/server/handlers/pages/[id]/apply-template/route')
  pages = await import('@/server/handlers/pages/route')
  detail = await import('@/server/handlers/pages/[id]/route')
  templates = await import('@/server/handlers/templates/route')
  workspaces = await import('@/server/handlers/workspaces/route')
})
it('inserts, refuses replace on content and a locked page, and records the apply', async () => {
  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Apply' }))
  ).json()
  await seatOwnerIn(w.workspace.id)
  const scope = `workspaceId=${w.workspace.id}`
  const tpl = await (
    await templates.POST(
      req(`templates?${scope}`, 'POST', { action: 'save', title: 'Standup', body: '## Notes\n' }),
    )
  ).json()
  const page = (
    await (
      await pages.POST(req(`pages?${scope}`, 'POST', { title: 'Day', markdown: 'Intro' }))
    ).json()
  ).page
  const url = `pages/${page.id}/apply-template?${scope}`
  const ctx = { params: Promise.resolve({ id: page.id }) }
  const post = (b: unknown, anon = false) => apply.POST(req(url, 'POST', b, anon), ctx)
  expect((await post({ templateId: tpl.template.id, mode: 'insert' }, true)).status).toBe(401)
  expect((await post({ templateId: tpl.template.id, mode: 'replace' })).status).toBe(409)
  expect((await post({ templateId: 'nope', mode: 'insert' })).status).toBe(404)
  const ok = await post({ templateId: tpl.template.id, mode: 'insert' })
  expect(ok.status).toBe(200)
  const read = await (await detail.GET(req(`pages/${page.id}?${scope}`), ctx)).json()
  expect(read.markdown).toContain('Intro')
  expect(read.markdown).toContain('## Notes')
  await detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { locked: true }), ctx)
  const locked = await post({ templateId: tpl.template.id, mode: 'insert' })
  expect(locked.status).toBe(409)
})
it('suffixes a template name that is already taken when saving from a page', async () => {
  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Names' }))
  ).json()
  await seatOwnerIn(w.workspace.id)
  const scope = `workspaceId=${w.workspace.id}`
  const page = (
    await (await pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'x' }))).json()
  ).page
  const save = async () =>
    (
      await (
        await templates.POST(
          req(`templates?${scope}`, 'POST', {
            action: 'save-from-page',
            pageId: page.id,
            title: 'Plan',
          }),
        )
      ).json()
    ).template.title as string
  expect(await save()).toBe('Plan')
  expect(await save()).toBe('Plan 2')
})
