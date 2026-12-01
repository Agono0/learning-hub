import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'historyblocks-')), 'db.sqlite')

type Ctx = { params: Promise<{ id: string; version: string }> }
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  list: typeof import('@/server/handlers/pages/[id]/history/route')
  one: typeof import('@/server/handlers/pages/[id]/history/[version]/route')
  restore: typeof import('@/server/handlers/pages/[id]/history/[version]/restore/route')
  pin: typeof import('@/server/handlers/pages/[id]/history/[version]/pin/route')
  diff: typeof import('@/server/handlers/pages/[id]/history/diff/route')
  registry: typeof import('@/hub/handlers-registry')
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
const ctx = (id: string, version = '1'): Ctx => ({ params: Promise.resolve({ id, version }) })
beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    list: await import('@/server/handlers/pages/[id]/history/route'),
    one: await import('@/server/handlers/pages/[id]/history/[version]/route'),
    restore: await import('@/server/handlers/pages/[id]/history/[version]/restore/route'),
    pin: await import('@/server/handlers/pages/[id]/history/[version]/pin/route'),
    diff: await import('@/server/handlers/pages/[id]/history/diff/route'),
    registry: await import('@/hub/handlers-registry'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'First\n\nKeep' }))
  ).json()
  await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Second\n\nKeep' }),
    ctx(page.id),
  )
  return { scope, id: page.id as string, workspaceId: workspace.id as string }
}

it('restores only the selected block and keeps the rest of the page', async () => {
  const { scope, id } = await setup('History block restore')
  const diff = await (
    await H.diff.GET(req(`pages/${id}/history/diff?${scope}&from=1&to=2`), ctx(id))
  ).json()
  const firstId = diff.diff.removed[0].id as string
  const res = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', { blockIds: [firstId] }),
    ctx(id, '1'),
  )
  expect(res.status).toBe(200)
  expect(await res.json()).toMatchObject({
    scope: 'blocks',
    blocksAdded: 1,
    blocksReplaced: 0,
    blocksRemoved: 0,
    version: 3,
  })
  const page = await (await H.detail.GET(req(`pages/${id}?${scope}`), ctx(id))).json()
  expect(JSON.stringify(page)).toContain('First')
  expect(JSON.stringify(page)).toContain('Second')
  expect(JSON.stringify(page)).toContain('Keep')
})

it('refuses a block id the version never had and a request with no session', async () => {
  const { scope, id } = await setup('History block errors')
  const bad = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', { blockIds: ['nope'] }),
    ctx(id, '1'),
  )
  expect(bad.status).toBe(404)
  const empty = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', { blockIds: [] }),
    ctx(id, '1'),
  )
  expect(empty.status).toBe(400)
  const anon = await H.restore.POST(
    new Request(`http://localhost/api/pages/${id}/history/1/restore?${scope}`, { method: 'POST' }),
    ctx(id, '1'),
  )
  expect(anon.status).toBe(401)
})
