import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it, vi } from 'vitest'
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
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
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
  ).toBe(403)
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

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: transport.get, apiSend: transport.send }))
it('uses the shared transport for reads and writes, preserving scope and payload', async () => {
  const { pagesRequest } = await import('@/lib/pages-api')
  transport.get.mockResolvedValue({ pages: [] })
  transport.send.mockResolvedValue({ page: { id: 'p' } })
  const directFetch = vi
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('raw fetch forbidden'))
  try {
    await expect(pagesRequest('pages?trash=1', 'scope')).resolves.toEqual({ pages: [] })
    expect(transport.get).toHaveBeenCalledWith('/api/pages?trash=1&workspaceId=scope')
    await pagesRequest('pages/p', 'scope', 'PATCH', { markdown: 'Body' })
    expect(transport.send).toHaveBeenCalledWith('/api/pages/p?workspaceId=scope', 'PATCH', {
      markdown: 'Body',
    })
    expect(directFetch).not.toHaveBeenCalled()
  } finally {
    directFetch.mockRestore()
  }
})

it('searches only the scoped title set and enforces icon length', async () => {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Search API' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'أحمد search' }))
  ).json()
  const result = await (
    await H.pages.GET(req(`pages?${scope}&q=${encodeURIComponent('أحمد')}`))
  ).json()
  expect(result.pages.map((p: { id: string }) => p.id)).toEqual([page.id])
  expect(
    (
      await H.detail.PATCH(
        req(`pages/${page.id}?${scope}`, 'PATCH', { icon: 'x'.repeat(17) }),
        ctx(page.id),
      )
    ).status,
  ).toBe(400)
  expect(
    (await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { icon: '📚' }), ctx(page.id)))
      .status,
  ).toBe(200)
})

it('creates a history version for a changing PATCH, none for an identical one, and restores a trashed page from history', async () => {
  const history = await import('@/server/handlers/pages/[id]/history/route')
  const restoreVersion =
    await import('@/server/handlers/pages/[id]/history/[version]/restore/route')
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'History API' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Hist', markdown: 'First' }))
  ).json()
  const list = async () =>
    (await (await history.GET(req(`pages/${page.id}/history?${scope}`), ctx(page.id))).json())
      .versions as { version: number; reason: string }[]
  expect(await list()).toEqual([])
  await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Second' }),
    ctx(page.id),
  )
  expect((await list()).map((v) => [v.version, v.reason])).toEqual([
    [2, 'save'],
    [1, 'baseline'],
  ])
  await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Second' }),
    ctx(page.id),
  )
  expect(await list()).toHaveLength(2)
  await H.detail.DELETE(req(`pages/${page.id}?${scope}`, 'DELETE'), ctx(page.id))
  expect(await list()).toHaveLength(2)
  const vctx = { params: Promise.resolve({ id: page.id, version: '1' }) }
  const restored = await restoreVersion.POST(
    req(`pages/${page.id}/history/1/restore?${scope}`, 'POST', {}),
    vctx,
  )
  expect(restored.status).toBe(200)
  expect((await restored.json()).restoredFromTrash).toBe(true)
  const detail = await (await H.detail.GET(req(`pages/${page.id}?${scope}`), ctx(page.id))).json()
  expect(detail.page.deletedAt).toBeNull()
  expect(detail.markdown).toContain('First')
})
