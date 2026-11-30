import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'blocksapi-')), 'db.sqlite')

type Ctx = { params: Promise<{ id: string }> }
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  blocks: typeof import('@/server/handlers/pages/[id]/blocks/route')
  registry: typeof import('@/hub/handlers-registry')
}
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string): Ctx => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    blocks: await import('@/server/handlers/pages/[id]/blocks/route'),
    registry: await import('@/hub/handlers-registry'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'Body' }))
  ).json()
  return { scope, id: page.id as string, workspaceId: workspace.id as string }
}

it('serves the block tree, applies ordered operations and scopes the page', async () => {
  const { scope, id, workspaceId } = await setup('Blocks routes')

  const empty = await (await H.blocks.GET(req(`pages/${id}/blocks?${scope}`), ctx(id))).json()
  expect(empty.blocks).toEqual([])

  const inserted = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', {
        ops: [
          { kind: 'insert', type: 'paragraph', text: [{ t: 'First block' }] },
          { kind: 'insert', type: 'to_do', text: [{ t: 'Second block' }] },
        ],
      }),
      ctx(id),
    )
  ).json()
  expect(inserted.blocks.map((b: { type: string }) => b.type)).toEqual(['paragraph', 'to_do'])
  const first = inserted.blocks[0].id as string
  const second = inserted.blocks[1].id as string

  const edited = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', {
        ops: [
          { kind: 'update', id: first, text: [{ t: 'Renamed' }] },
          { kind: 'convert', id: second, type: 'heading' },
          { kind: 'move', id: second, parentId: first, index: 0 },
        ],
      }),
      ctx(id),
    )
  ).json()
  expect(edited.blocks.find((b: { id: string }) => b.id === first).text).toEqual([{ t: 'Renamed' }])
  expect(edited.blocks.find((b: { id: string }) => b.id === second)).toMatchObject({
    type: 'heading',
    parentId: first,
  })

  const deleted = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [{ kind: 'delete', id: first }] }),
      ctx(id),
    )
  ).json()
  const tombstone = deleted.blocks.find((b: { id: string }) => b.id === first)
  expect(tombstone.deletedAt).toBeTruthy()

  const restored = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [{ kind: 'restore', id: first }] }),
      ctx(id),
    )
  ).json()
  expect(restored.blocks.find((b: { id: string }) => b.id === first).deletedAt).toBeFalsy()

  const wrongScope = await H.blocks.GET(
    req(`pages/${id}/blocks?workspaceId=${workspaceId}x`),
    ctx(id),
  )
  expect(wrongScope.status).toBe(400)

  const missing = await H.blocks.GET(req(`pages/missing/blocks?${scope}`), ctx('missing'))
  expect(missing.status).toBe(404)
})

it('refuses a bad operation with a 400 and leaves the page unchanged', async () => {
  const { scope, id } = await setup('Blocks validation')

  const unknown = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [{ kind: 'insert', type: 'nope' }] }),
    ctx(id),
  )
  expect(unknown.status).toBe(400)

  const after = await (await H.blocks.GET(req(`pages/${id}/blocks?${scope}`), ctx(id))).json()
  expect(after.blocks).toEqual([])

  const badBody = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [] }),
    ctx(id),
  )
  expect(badBody.status).toBe(400)
})

it('is registered in the hub handler registry', () => {
  const route = H.registry.matchRoute('PATCH', '/api/pages/01JABCDEFGHJKMNPQRSTVWXYZ0/blocks')
  expect(route?.params.id).toBe('01JABCDEFGHJKMNPQRSTVWXYZ0')
})
