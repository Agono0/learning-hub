/**
 * Ambiguous link list and pick (spec 05 KNW-247). Both routes run with the owner session and answer
 * 401 without one; the pick must be one of the candidates and binds the link without changing words.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'ambiguous-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  list: typeof import('@/server/handlers/links/ambiguous/route')
  resolve: typeof import('@/server/handlers/links/ambiguous/resolve/route')
  links: typeof import('@/server/handlers/pages/[id]/links/route')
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
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    list: await import('@/server/handlers/links/ambiguous/route'),
    resolve: await import('@/server/handlers/links/ambiguous/resolve/route'),
    links: await import('@/server/handlers/pages/[id]/links/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown = 'One') =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const m1 = await make('Mercury')
  const m2 = await make('Mercury')
  const other = await make('Venus')
  const source = await make('Source')
  await H.detail.PATCH(
    req(`pages/${source.id}?${scope}`, 'PATCH', { markdown: 'See [[Mercury]] and [[Venus]]' }),
    ctx(source.id),
  )
  return { scope, m1, m2, other, source }
}

it('answers 401 without an owner session on both routes', async () => {
  const { scope, source } = await setup('Auth')
  expect((await H.list.GET(req(`links/ambiguous?${scope}`, 'GET', undefined, {}))).status).toBe(401)
  const res = await H.resolve.POST(
    req(
      `links/ambiguous/resolve?${scope}`,
      'POST',
      { sourcePageId: source.id, blockId: 'x', runIndex: 0, title: 'Mercury', targetPageId: 'y' },
      {},
    ),
  )
  expect(res.status).toBe(401)
})

it('lists the link that two pages answer to and not the one that resolves', async () => {
  const { scope, m1, m2, source } = await setup('List')
  const body = await (await H.list.GET(req(`links/ambiguous?${scope}`))).json()
  expect(body.links).toHaveLength(1)
  expect(body.links[0]).toMatchObject({ sourcePageId: source.id, title: 'Mercury' })
  expect(body.links[0].candidates.map((c: { pageId: string }) => c.pageId).sort()).toEqual(
    [m1.id, m2.id].sort(),
  )
  const scoped = await (await H.list.GET(req(`links/ambiguous?${scope}&pageId=${m1.id}`))).json()
  expect(scoped.links).toEqual([])
  expect((await H.list.GET(req(`links/ambiguous?${scope}&pageId=nope`))).status).toBe(404)
})

it('binds the link to the chosen page and the list empties', async () => {
  const { scope, m2, source } = await setup('Bind')
  const [link] = (await (await H.list.GET(req(`links/ambiguous?${scope}`))).json()).links
  const res = await H.resolve.POST(
    req(`links/ambiguous/resolve?${scope}`, 'POST', {
      sourcePageId: source.id,
      blockId: link.blockId,
      runIndex: link.runIndex,
      title: link.title,
      targetPageId: m2.id,
    }),
  )
  expect(res.status).toBe(200)
  expect((await (await H.list.GET(req(`links/ambiguous?${scope}`))).json()).links).toEqual([])
  const out = await (
    await H.links.GET(req(`pages/${source.id}/links?${scope}`), ctx(source.id))
  ).json()
  const merc = out.links.find((l: { rawTarget: string }) => l.rawTarget === m2.id)
  expect(merc?.targetPageId).toBe(m2.id)
})

it('rejects a pick outside the candidates, a stale link and an unknown field', async () => {
  const { scope, other, source } = await setup('Reject')
  const [link] = (await (await H.list.GET(req(`links/ambiguous?${scope}`))).json()).links
  const base = {
    sourcePageId: source.id,
    blockId: link.blockId,
    runIndex: link.runIndex,
    title: link.title,
  }
  const post = (extra: Record<string, unknown>) =>
    H.resolve.POST(req(`links/ambiguous/resolve?${scope}`, 'POST', { ...base, ...extra }))
  expect((await post({ targetPageId: other.id })).status).toBe(400)
  expect((await post({ targetPageId: other.id, actorId: 'x' })).status).toBe(400)
  expect((await post({ targetPageId: other.id, runIndex: 99 })).status).toBe(400)
  expect((await post({ targetPageId: other.id, sourcePageId: 'nope' })).status).toBe(404)
})
