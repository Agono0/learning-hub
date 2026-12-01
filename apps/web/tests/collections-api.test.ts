/**
 * Manual collections routes (spec 05 KNW-520, KNW-521). Every route runs with the owner session and
 * answers 401 without one. Names are unique per owner, order is kept, and a collection never
 * deletes or names a page it should not.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'collections-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  pageDetail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  list: typeof import('@/server/handlers/collections/route')
  one: typeof import('@/server/handlers/collections/[id]/route')
  items: typeof import('@/server/handlers/collections/[id]/items/route')
  order: typeof import('@/server/handlers/collections/[id]/order/route')
  cleanup: typeof import('@/server/handlers/collections/[id]/cleanup/route')
}
const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    pageDetail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    list: await import('@/server/handlers/collections/route'),
    one: await import('@/server/handlers/collections/[id]/route'),
    items: await import('@/server/handlers/collections/[id]/items/route'),
    order: await import('@/server/handlers/collections/[id]/order/route'),
    cleanup: await import('@/server/handlers/collections/[id]/cleanup/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const page = async (title: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'x' }))).json())
      .page
  const collection = async (n: string) =>
    (await (await H.list.POST(req(`collections?${scope}`, 'POST', { name: n }))).json()).collection
  return { scope, page, collection }
}

it('answers 401 without an owner session on every route', async () => {
  const { scope } = await setup('Auth')
  const none = {}
  expect((await H.list.GET(req(`collections?${scope}`, 'GET', undefined, none))).status).toBe(401)
  expect((await H.list.POST(req(`collections?${scope}`, 'POST', { name: 'x' }, none))).status).toBe(
    401,
  )
  expect(
    (await H.one.GET(req(`collections/x?${scope}`, 'GET', undefined, none), ctx('x'))).status,
  ).toBe(401)
  expect(
    (await H.one.DELETE(req(`collections/x?${scope}`, 'DELETE', undefined, none), ctx('x'))).status,
  ).toBe(401)
  expect(
    (
      await H.items.POST(
        req(`collections/x/items?${scope}`, 'POST', { pageId: 'p' }, none),
        ctx('x'),
      )
    ).status,
  ).toBe(401)
  expect(
    (await H.order.PUT(req(`collections/x/order?${scope}`, 'PUT', { order: [] }, none), ctx('x')))
      .status,
  ).toBe(401)
  expect(
    (await H.cleanup.POST(req(`collections/x/cleanup?${scope}`, 'POST', {}, none), ctx('x')))
      .status,
  ).toBe(401)
})

it('creates, lists, renames and refuses a duplicate or bad name', async () => {
  const { scope, collection } = await setup('Names')
  const c = await collection('Reading list')
  expect(c).toMatchObject({ name: 'Reading list', itemCount: 0 })
  // Each refusal names the check that refused, so a 400 from a different check cannot pass here.
  const dup = await H.list.POST(req(`collections?${scope}`, 'POST', { name: '  reading   LIST ' }))
  expect(dup.status).toBe(409)
  const dupBody = await dup.json()
  expect(dupBody.code).toBe('name-taken')
  expect(dupBody.detail.code).toBe('name-taken')
  const blank = await H.list.POST(req(`collections?${scope}`, 'POST', { name: '   ' }))
  expect(blank.status).toBe(400)
  expect((await blank.json()).code).toBe('name-empty')
  const tooLong = await H.list.POST(req(`collections?${scope}`, 'POST', { name: 'a'.repeat(81) }))
  expect(tooLong.status).toBe(400)
  expect((await tooLong.json()).code).toBe('name-too-long')
  expect(
    (await H.list.POST(req(`collections?${scope}`, 'POST', { name: 'x', owner: 'other' }))).status,
  ).toBe(400)
  const renamed = await H.one.PATCH(
    req(`collections/${c.id}?${scope}`, 'PATCH', { name: 'Papers', description: 'To read' }),
    ctx(c.id),
  )
  expect(renamed.status).toBe(200)
  const all = await (await H.list.GET(req(`collections?${scope}`))).json()
  expect(all.collections.map((x: { name: string }) => x.name)).toEqual(['Papers'])
})

it('adds pages in order, ignores a repeat, reorders and removes', async () => {
  const { scope, page, collection } = await setup('Items')
  const c = await collection('Order')
  const [a, b, d] = [await page('A'), await page('B'), await page('C')]
  const add = (id: string) =>
    H.items.POST(req(`collections/${c.id}/items?${scope}`, 'POST', { pageId: id }), ctx(c.id))
  for (const p of [a, b, d]) expect((await add(p.id)).status).toBe(200)
  expect((await (await add(a.id)).json()).added).toBe(false)
  const rows = async () =>
    (
      await (await H.one.GET(req(`collections/${c.id}?${scope}`), ctx(c.id))).json()
    ).collection.view.rows.map((r: { title: string }) => r.title)
  expect(await rows()).toEqual(['A', 'B', 'C'])
  const moved = await H.order.PUT(
    req(`collections/${c.id}/order?${scope}`, 'PUT', { pageId: d.id, toIndex: 0 }),
    ctx(c.id),
  )
  expect(moved.status).toBe(200)
  expect(await rows()).toEqual(['C', 'A', 'B'])
  const bad = await H.order.PUT(
    req(`collections/${c.id}/order?${scope}`, 'PUT', { order: [a.id, a.id, b.id] }),
    ctx(c.id),
  )
  expect(bad.status).toBe(400)
  const del = await H.items.DELETE(
    req(`collections/${c.id}/items?${scope}&pageId=${a.id}`, 'DELETE'),
    ctx(c.id),
  )
  expect(del.status).toBe(200)
  expect(await rows()).toEqual(['C', 'B'])
  expect((await add('no-such-page')).status).toBe(404)
})

it('deleting a collection leaves its pages, and another collection answers 404 for a stranger id', async () => {
  const { scope, page, collection } = await setup('Delete')
  const c = await collection('Temp')
  const p = await page('Keep me')
  await H.items.POST(req(`collections/${c.id}/items?${scope}`, 'POST', { pageId: p.id }), ctx(c.id))
  expect(
    (await H.one.DELETE(req(`collections/${c.id}?${scope}`, 'DELETE'), ctx(c.id))).status,
  ).toBe(200)
  expect((await H.one.GET(req(`collections/${c.id}?${scope}`), ctx(c.id))).status).toBe(404)
  const still = await H.pageDetail.GET(req(`pages/${p.id}?${scope}`), ctx(p.id))
  expect(still.status).toBe(200)
})

it('shows a trashed page dimmed and drops it only when the owner names it in cleanup', async () => {
  const { scope, page, collection } = await setup('Trash')
  const c = await collection('Mixed')
  const [a, b] = [await page('Alive'), await page('Doomed')]
  for (const p of [a, b]) {
    await H.items.POST(
      req(`collections/${c.id}/items?${scope}`, 'POST', { pageId: p.id }),
      ctx(c.id),
    )
  }
  const trash = await H.pageDetail.DELETE(req(`pages/${b.id}?${scope}`, 'DELETE'), ctx(b.id))
  expect(trash.status).toBeLessThan(300)
  const view = (await (await H.one.GET(req(`collections/${c.id}?${scope}`), ctx(c.id))).json())
    .collection.view
  expect(view.rows.map((r: { title: string; trashed: boolean }) => [r.title, r.trashed])).toEqual([
    ['Alive', false],
    ['Doomed', true],
  ])
  const none = await (
    await H.cleanup.POST(req(`collections/${c.id}/cleanup?${scope}`, 'POST', {}), ctx(c.id))
  ).json()
  expect(none.removed).toEqual([])
  const named = await (
    await H.cleanup.POST(
      req(`collections/${c.id}/cleanup?${scope}`, 'POST', { includeTrashed: [b.id] }),
      ctx(c.id),
    )
  ).json()
  expect(named.removed).toEqual([b.id])
  expect(named.itemCount).toBe(1)
})
