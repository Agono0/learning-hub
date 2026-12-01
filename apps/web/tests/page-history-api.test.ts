import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'historyapi-')), 'db.sqlite')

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

it('serves list, preview, compare, pin and restore, scoped to the workspace', async () => {
  const { scope, id } = await setup('History routes')
  const list = await (await H.list.GET(req(`pages/${id}/history?${scope}`), ctx(id))).json()
  expect(list.versions.map((v: { version: number }) => v.version)).toEqual([2, 1])
  const preview = await (
    await H.one.GET(req(`pages/${id}/history/1?${scope}`), ctx(id, '1'))
  ).json()
  expect(preview.markdown).toContain('First')
  expect(preview.markdown).not.toContain('Second')
  const diff = await (
    await H.diff.GET(req(`pages/${id}/history/diff?${scope}&from=1&to=2`), ctx(id))
  ).json()
  expect(diff.diff.added.map((e: { after: string }) => e.after)).toEqual(['Second'])
  expect(diff.diff.removed.map((e: { before: string }) => e.before)).toEqual(['First'])
  expect(diff.diff.unchanged).toBe(1)
  const vsNow = await (
    await H.diff.GET(req(`pages/${id}/history/diff?${scope}&from=1`), ctx(id))
  ).json()
  expect(vsNow.to).toBeNull()
  const pinned = await H.pin.POST(
    req(`pages/${id}/history/1/pin?${scope}`, 'POST', { name: 'Draft one' }),
    ctx(id, '1'),
  )
  expect(pinned.status).toBe(200)
  expect(
    (await (await H.list.GET(req(`pages/${id}/history?${scope}`), ctx(id))).json()).versions.find(
      (v: { version: number }) => v.version === 1,
    ),
  ).toMatchObject({ pinned: true, name: 'Draft one' })
  expect(
    (await H.pin.DELETE(req(`pages/${id}/history/1/pin?${scope}`, 'DELETE'), ctx(id, '1'))).status,
  ).toBe(200)
  const restored = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', {}),
    ctx(id, '1'),
  )
  expect(restored.status).toBe(200)
  expect(await restored.json()).toMatchObject({ restoredVersion: 1, version: 3 })
})

it('answers with stable status codes for bad input, other workspaces and locked pages', async () => {
  const { scope, id } = await setup('History errors')
  const get = (v: string, extra = '') =>
    H.one.GET(req(`pages/${id}/history/${v}?${scope}${extra}`), ctx(id, v))
  expect((await get('99')).status).toBe(404)
  expect((await get('abc')).status).toBe(400)
  expect((await get('0')).status).toBe(400)
  expect((await H.list.GET(req(`pages/${id}/history`), ctx(id))).status).toBe(400)
  expect(
    (await H.list.GET(req(`pages/${id}/history?workspaceId=00000000000000000000000009`), ctx(id)))
      .status,
  ).toBe(403)
  expect((await H.diff.GET(req(`pages/${id}/history/diff?${scope}`), ctx(id))).status).toBe(400)
  expect(
    (
      await H.pin.POST(
        req(`pages/${id}/history/1/pin?${scope}`, 'POST', { name: 'x'.repeat(61) }),
        ctx(id, '1'),
      )
    ).status,
  ).toBe(400)
  await H.detail.PATCH(req(`pages/${id}?${scope}`, 'PATCH', { locked: true }), ctx(id))
  const locked = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', {}),
    ctx(id, '1'),
  )
  expect(locked.status).toBe(409)
})

it('refuses the 21st pin with a conflict', async () => {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Pin cap' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'v0' }))
  ).json()
  const realNow = Date.now
  let clock = realNow()
  Date.now = () => clock
  try {
    for (let k = 1; k <= 21; k++) {
      clock += 120_000
      await H.detail.PATCH(
        req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: `v${k}` }),
        ctx(page.id),
      )
    }
  } finally {
    Date.now = realNow
  }
  for (let v = 1; v <= 20; v++)
    expect(
      (
        await H.pin.POST(
          req(`pages/${page.id}/history/${v}/pin?${scope}`, 'POST', {}),
          ctx(page.id, String(v)),
        )
      ).status,
    ).toBe(200)
  const over = await H.pin.POST(
    req(`pages/${page.id}/history/21/pin?${scope}`, 'POST', {}),
    ctx(page.id, '21'),
  )
  expect(over.status).toBe(409)
})

it('registers the history routes in the hub so `diff` is not read as a version', () => {
  const { matchRoute } = H.registry
  const diff = matchRoute('GET', '/api/pages/abc/history/diff')
  expect(diff?.handler).toBe(H.diff.GET)
  expect(diff?.params).toEqual({ id: 'abc' })
  const one = matchRoute('GET', '/api/pages/abc/history/7')
  expect(one?.handler).toBe(H.one.GET)
  expect(one?.params).toEqual({ id: 'abc', version: '7' })
  expect(matchRoute('GET', '/api/pages/abc/history')?.handler).toBe(H.list.GET)
  expect(matchRoute('POST', '/api/pages/abc/history/7/restore')?.handler).toBe(H.restore.POST)
  expect(matchRoute('POST', '/api/pages/abc/history/7/pin')?.handler).toBe(H.pin.POST)
  expect(matchRoute('DELETE', '/api/pages/abc/history/7/pin')?.handler).toBe(H.pin.DELETE)
})
