import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'bulk-api-')), 'db.sqlite')
const request = (scope: string, body?: unknown) =>
  new Request(`http://localhost/api/pages/test/blocks?workspaceId=${scope}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

it('deletes a selection, keeps a locked block, and restores in place', async () => {
  const store = await import('@learning-hub/db')
  const { newBlockId } = await import('@learning-hub/core/blocks')
  const api = await import('@/server/handlers/pages/[id]/blocks/route')
  const workspace = store.createPageWorkspace('Bulk')
  const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Bulk' })
  const context = { params: Promise.resolve({ id: page.id }) }
  const ids = [0, 1, 2, 3, 4].map(() => newBlockId())
  for (const id of ids) store.insertPageBlock({ id, pageId: page.id, type: 'paragraph' })
  const post = (body: unknown, scope = workspace.id) => api.POST(request(scope, body), context)
  const live = async () =>
    (
      (await (await api.GET(request(workspace.id), context)).json()) as {
        blocks: { id: string }[]
      }
    ).blocks.map((b) => b.id)

  expect((await post({ op: 'block.lock', blockId: ids[2], locked: true })).status).toBe(200)
  const res = await post({ op: 'block.deleteMany', ids: [ids[0], ids[2], ids[4]] })
  expect(res.status).toBe(200)
  const out = await res.json()
  expect(out.deletedIds).toEqual([ids[0], ids[4]])
  expect(out.keptLockedIds).toEqual([ids[2]])
  expect(await live()).toEqual([ids[1], ids[2], ids[3]])

  const back = await post({ op: 'block.restoreMany', ids: [ids[0], ids[4]] })
  expect((await back.json()).restoredIds).toEqual([ids[0], ids[4]])
  expect(await live()).toEqual(ids)
})

it('answers 404 before removing anything, refuses other workspaces and locked pages', async () => {
  const store = await import('@learning-hub/db')
  const { newBlockId } = await import('@learning-hub/core/blocks')
  const api = await import('@/server/handlers/pages/[id]/blocks/route')
  const workspace = store.createPageWorkspace('Bulk2')
  const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Bulk2' })
  const context = { params: Promise.resolve({ id: page.id }) }
  const a = newBlockId()
  store.insertPageBlock({ id: a, pageId: page.id, type: 'paragraph' })
  const post = (body: unknown, scope = workspace.id) => api.POST(request(scope, body), context)
  expect((await post({ op: 'block.deleteMany', ids: [a, 'missing'] })).status).toBe(404)
  const state = await (await api.GET(request(workspace.id), context)).json()
  expect(state.blocks.map((b: { id: string }) => b.id)).toEqual([a])
  expect(
    (await post({ op: 'block.deleteMany', ids: [a] }, '00000000000000000000000009')).status,
  ).toBe(404)
  store.updateStoredPage(page.id, workspace.id, { locked: true })
  expect((await post({ op: 'block.deleteMany', ids: [a] })).status).toBe(409)
})
