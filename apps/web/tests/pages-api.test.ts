import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagesapi-')), 'db.sqlite')
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  move: typeof import('@/server/handlers/pages/[id]/move/route')
  restore: typeof import('@/server/handlers/pages/[id]/restore/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
}
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    move: await import('@/server/handlers/pages/[id]/move/route'),
    restore: await import('@/server/handlers/pages/[id]/restore/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})
it('serves scoped CRUD, lock, trash and restore and refuses cross-workspace access', async () => {
  const w = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'API workspace' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const created = await H.pages.POST(
    req(`pages?${scope}`, 'POST', { title: 'API page', markdown: '**Body**' }),
  )
  expect(created.status).toBe(201)
  const { page } = await created.json()
  expect((await H.detail.GET(req(`pages/${page.id}?${scope}`), ctx(page.id))).status).toBe(200)
  expect((await H.pages.GET(req('pages'))).status).toBe(400)
  expect(
    (
      await H.detail.GET(
        req(`pages/${page.id}?workspaceId=00000000000000000000000009`),
        ctx(page.id),
      )
    ).status,
  ).toBe(404)
  expect(
    (
      await H.detail.PATCH(
        req(`pages/${page.id}?${scope}`, 'PATCH', { locked: true }),
        ctx(page.id),
      )
    ).status,
  ).toBe(200)
  expect(
    (
      await H.detail.PATCH(
        req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'No' }),
        ctx(page.id),
      )
    ).status,
  ).toBe(409)
  await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { locked: false }), ctx(page.id))
  expect(
    (
      await H.move.POST(
        req(`pages/${page.id}/move?${scope}`, 'POST', { parentId: page.id }),
        ctx(page.id),
      )
    ).status,
  ).toBe(400)
  expect(
    (await H.detail.DELETE(req(`pages/${page.id}?${scope}`, 'DELETE'), ctx(page.id))).status,
  ).toBe(200)
  expect((await (await H.pages.GET(req(`pages?${scope}`))).json()).pages).toHaveLength(0)
  expect(
    (await H.restore.POST(req(`pages/${page.id}/restore?${scope}`, 'POST'), ctx(page.id))).status,
  ).toBe(200)
})
it('rejects undeclared API fields instead of mutating identity', async () => {
  const w = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Strict' }))
  ).json()
  expect(
    (
      await H.pages.POST(
        req(`pages?workspaceId=${w.workspace.id}`, 'POST', { title: 'X', kind: 'database' }),
      )
    ).status,
  ).toBe(400)
})
