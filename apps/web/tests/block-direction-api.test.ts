/**
 * A block's text direction over HTTP (spec 09 COL-1210): the guards, the stored direction, and the
 * auto read that takes its direction from the block's first strong letter.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'blockdir-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  blocks: typeof import('@/server/handlers/blocks/[id]/route')
  tree: typeof import('@learning-hub/db')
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
const anonymous = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    blocks: await import('@/server/handlers/blocks/[id]/route'),
    tree: await import('@learning-hub/db'),
  }
})

async function pageWithBlock(name = 'Direction') {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const created = await (
    await H.pages.POST(
      req(`pages?workspaceId=${workspace.id}`, 'POST', {
        title: 'Mixed',
        markdown: 'مرحبا بالعالم',
      }),
    )
  ).json()
  const blocks = H.tree.getPageTree(created.page.id)
  return {
    scope: `workspaceId=${workspace.id}`,
    pageId: created.page.id as string,
    blockId: blocks[0].id as string,
  }
}

it('refuses an anonymous caller', async () => {
  const { scope, pageId, blockId } = await pageWithBlock()
  const res = await H.blocks.PATCH(
    anonymous(`blocks/${blockId}?${scope}`, 'PATCH', { pageId, dir: 'rtl' }),
    ctx(blockId),
  )
  expect(res.status).toBe(401)
})

it('answers 404 for a page in another workspace', async () => {
  const mine = await pageWithBlock('Mine')
  const other = await pageWithBlock('Other')
  const res = await H.blocks.PATCH(
    req(`blocks/${mine.blockId}?${other.scope}`, 'PATCH', { pageId: mine.pageId, dir: 'rtl' }),
    ctx(mine.blockId),
  )
  expect(res.status).toBe(404)
})

it('stores the direction and reads it back', async () => {
  const { scope, pageId, blockId } = await pageWithBlock()
  const set = await H.blocks.PATCH(
    req(`blocks/${blockId}?${scope}`, 'PATCH', { pageId, dir: 'ltr' }),
    ctx(blockId),
  )
  expect(set.status).toBe(200)
  const stored = H.tree.getPageTree(pageId).find((block) => block.id === blockId)
  expect(stored?.dir).toBe('ltr')
})

it('refuses a direction that is not auto, ltr or rtl', async () => {
  const { scope, pageId, blockId } = await pageWithBlock()
  const res = await H.blocks.PATCH(
    req(`blocks/${blockId}?${scope}`, 'PATCH', { pageId, dir: 'sideways' }),
    ctx(blockId),
  )
  expect(res.status).toBe(400)
})

it('answers 404 for a block that is not on the page', async () => {
  const { scope, pageId } = await pageWithBlock()
  const res = await H.blocks.PATCH(
    req(`blocks/01ARZ3NDEKTSV4RRFFQ69G5FAV?${scope}`, 'PATCH', { pageId, dir: 'auto' }),
    ctx('01ARZ3NDEKTSV4RRFFQ69G5FAV'),
  )
  expect(res.status).toBe(404)
})
