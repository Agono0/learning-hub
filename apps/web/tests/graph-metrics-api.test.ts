/**
 * GET /api/pages/graph/metrics (spec 05 KNW-200 to KNW-204): the numbers come from the stored
 * link graph, so a workspace with a linked pair reports one connection and the rest as orphans.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphmetrics-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  metrics: typeof import('@/server/handlers/pages/graph/metrics/route')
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
    workspaces: await import('@/server/handlers/workspaces/route'),
    metrics: await import('@/server/handlers/pages/graph/metrics/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const a = await make('Alpha', 'One')
  const b = await make('Beta', 'Two')
  const c = await make('Gamma', 'Three')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: `Link to [[${b.id}]]` }),
    ctx(a.id),
  )
  return { scope, a, b, c }
}

it('reports the stored graph numbers, the orphans and the broken links', async () => {
  const { scope, c } = await setup('Metrics')
  const body = await (await H.metrics.GET(req(`pages/graph/metrics?${scope}`))).json()
  expect(body.metrics.nodes).toBe(3)
  expect(body.metrics.linkedNodes).toBe(2)
  expect(body.metrics.connections).toBe(1)
  expect(body.orphans.map((o: { id: string }) => o.id)).toContain(c.id)
  expect(body.bridges).toEqual({ tooSmall: true })
})

it('counts a link to a missing page as broken', async () => {
  const { scope, a } = await setup('Broken')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: 'Link to [[no-such-page]]' }),
    ctx(a.id),
  )
  const body = await (await H.metrics.GET(req(`pages/graph/metrics?${scope}`))).json()
  expect(body.brokenLinks).toEqual([expect.objectContaining({ id: a.id, count: 1 })])
})
