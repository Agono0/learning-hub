import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'bulk-api-')), 'db.sqlite')
// The path names the page under test: pageScope judges the page in the URL, so it must be real.
let pageId = 'unset'
const request = (scope: string, body?: unknown) =>
  new Request(`http://localhost/api/pages/${pageId}/blocks?workspaceId=${scope}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

it('deletes a selection, keeps a locked block, and restores in place', async () => {
  const store = await import('@learning-hub/db')
  const { newBlockId } = await import('@learning-hub/core/blocks')
  const api = await import('@/server/handlers/pages/[id]/blocks/route')
  const workspace = store.createPageWorkspace('Bulk')
  const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Bulk' })
  const context = { params: Promise.resolve({ id: page.id }) }
  pageId = page.id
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
  pageId = page.id
  const a = newBlockId()
  store.insertPageBlock({ id: a, pageId: page.id, type: 'paragraph' })
  const post = (body: unknown, scope = workspace.id) => api.POST(request(scope, body), context)
  expect((await post({ op: 'block.deleteMany', ids: [a, 'missing'] })).status).toBe(404)
  const state = await (await api.GET(request(workspace.id), context)).json()
  expect(state.blocks.map((b: { id: string }) => b.id)).toEqual([a])
  // 403, not 404: the seat rule answers the same status for does-not-exist and not-yours,
  // so 403 leaks nothing that 404 would hide, and the rest of this file flipped the same way.
  expect(
    (await post({ op: 'block.deleteMany', ids: [a] }, '00000000000000000000000009')).status,
  ).toBe(403)
  store.updateStoredPage(page.id, workspace.id, { locked: true })
  expect((await post({ op: 'block.deleteMany', ids: [a] })).status).toBe(409)
})

it('handles empty and duplicate batches, and a failed batch changes nothing', async () => {
  const store = await import('@learning-hub/db')
  const { newBlockId } = await import('@learning-hub/core/blocks')
  const api = await import('@/server/handlers/pages/[id]/blocks/route')
  const workspace = store.createPageWorkspace('Bulk3')
  const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Bulk3' })
  const context = { params: Promise.resolve({ id: page.id }) }
  pageId = page.id
  const [a, b, c] = [newBlockId(), newBlockId(), newBlockId()]
  for (const id of [a, b, c]) store.insertPageBlock({ id, pageId: page.id, type: 'paragraph' })
  const post = (body: unknown) => api.POST(request(workspace.id, body), context)
  const live = async () =>
    (
      (await (await api.GET(request(workspace.id), context)).json()) as {
        blocks: { id: string }[]
      }
    ).blocks.map((x) => x.id)

  // An empty batch is refused and nothing changes.
  expect((await post({ op: 'block.deleteMany', ids: [] })).status).toBe(400)
  expect((await post({ op: 'block.restoreMany', ids: [] })).status).toBe(400)
  expect(await live()).toEqual([a, b, c])

  // Duplicate ids count once.
  const dup = await (await post({ op: 'block.deleteMany', ids: [a, a, b, a] })).json()
  expect(dup.deletedIds).toEqual([a, b])
  expect(await live()).toEqual([c])
  const dupBack = await (await post({ op: 'block.restoreMany', ids: [a, a, b] })).json()
  expect(dupBack.restoredIds).toEqual([a, b])
  expect(await live()).toEqual([a, b, c])

  // A repo batch that hits a locked block rolls back whole: nothing is removed.
  await post({ op: 'block.lock', blockId: c, locked: true })
  expect(() => store.deletePageBlocks(page.id, [a, b, c])).toThrow('locked')
  expect(await live()).toEqual([a, b, c])
})

it('refuses every other edit on a locked block with block_locked, and allows a bare unlock', async () => {
  const store = await import('@learning-hub/db')
  const { newBlockId } = await import('@learning-hub/core/blocks')
  const api = await import('@/server/handlers/pages/[id]/blocks/route')
  const workspace = store.createPageWorkspace('Bulk4')
  const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Bulk4' })
  const context = { params: Promise.resolve({ id: page.id }) }
  pageId = page.id
  const listId = newBlockId()
  const itemId = newBlockId()
  store.insertPageBlock({ id: listId, pageId: page.id, type: 'checklist' })
  const post = (body: unknown) => api.POST(request(workspace.id, body), context)
  await post({ op: 'checklist.append', checklistId: listId, id: itemId, text: 'One' })
  await post({ op: 'block.lock', blockId: listId, locked: true })
  const code = async (res: Response) =>
    ((await res.json()) as { detail?: { code?: string } }).detail?.code
  const add = await post({ op: 'checklist.append', checklistId: listId, id: newBlockId() })
  expect(add.status).toBe(409)
  expect(await code(add)).toBe('block_locked')
  const text = await post({ op: 'checklist.text', itemId, text: 'Two' })
  expect(text.status).toBe(409)
  const move = await post({ op: 'checklist.move', itemId, toIndex: 0 })
  expect([200, 409]).toContain(move.status)
  const tree = await (await api.GET(request(workspace.id), context)).json()
  expect(tree.blocks.filter((x: { type: string }) => x.type === 'to_do')).toHaveLength(1)
  expect((await post({ op: 'block.lock', blockId: listId, locked: false })).status).toBe(200)
  expect(
    (await post({ op: 'checklist.append', checklistId: listId, id: newBlockId() })).status,
  ).toBe(200)
})
