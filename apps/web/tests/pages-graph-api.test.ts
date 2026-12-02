import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagesgraph-')), 'db.sqlite')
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

it('serves the link graph, local graph, outgoing links and unlinked mentions, scoped', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const graph = await import('@/server/handlers/pages/graph/route')
  const local = await import('@/server/handlers/pages/[id]/graph/route')
  const links = await import('@/server/handlers/pages/[id]/links/route')
  const mentions = await import('@/server/handlers/pages/[id]/mentions/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Graph API' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const make = async (title: string, markdown: string) =>
    (await (await pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const target = await make('Spacing', 'body')
  const source = await make('Plan', 'Use [[Spacing]] and ![[Spacing]].')
  await make('Diary', 'spacing helped today')

  const g = await (await graph.GET(req(`pages/graph?${scope}`))).json()
  expect(g.nodes).toHaveLength(3)
  expect(g.edges).toEqual([{ from: source.id, to: target.id, weight: 2, kinds: ['page'] }])

  const l = await (
    await local.GET(req(`pages/${target.id}/graph?${scope}&depth=2`), ctx(target.id))
  ).json()
  expect(l.nodes.map((n: { id: string }) => n.id).sort()).toEqual([source.id, target.id].sort())

  const out = await (
    await links.GET(req(`pages/${source.id}/links?${scope}`), ctx(source.id))
  ).json()
  expect(out.links.map((x: { embed: boolean }) => x.embed)).toEqual([false, true])

  const m = await (
    await mentions.GET(req(`pages/${target.id}/mentions?${scope}`), ctx(target.id))
  ).json()
  expect(m.mentions).toHaveLength(1)
  expect(m.mentions[0].pageTitle).toBe('Diary')

  // "Link it": POST turns the listed mention into a link; a stale index is a 400.
  const bad = await mentions.POST(
    req(`pages/${target.id}/mentions?${scope}`, 'POST', {
      blockId: m.mentions[0].blockId,
      index: m.mentions[0].index + 2,
      match: m.mentions[0].match,
    }),
    ctx(target.id),
  )
  expect(bad.status).toBe(400)
  const ok = await mentions.POST(
    req(`pages/${target.id}/mentions?${scope}`, 'POST', {
      blockId: m.mentions[0].blockId,
      index: m.mentions[0].index,
      match: m.mentions[0].match,
    }),
    ctx(target.id),
  )
  expect(ok.status).toBe(200)
  const after = await (
    await mentions.GET(req(`pages/${target.id}/mentions?${scope}`), ctx(target.id))
  ).json()
  expect(after.mentions).toHaveLength(0)

  expect((await graph.GET(req('pages/graph'))).status).toBe(400)
  expect(
    (
      await links.GET(
        req(`pages/${source.id}/links?workspaceId=00000000000000000000000009`),
        ctx(source.id),
      )
    ).status,
  ).toBe(403)
})
