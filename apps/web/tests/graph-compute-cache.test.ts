/**
 * Compute-cache wiring (spec KNW-209): the metrics route answers a repeat
 * request on an unchanged graph from the cache, and a link write misses it.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphcache-')), 'db.sqlite')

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

it('serves a repeat metrics request from the cache and misses after a link write', async () => {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Cache' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const a = (
    await (
      await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'One', markdown: 'x' }))
    ).json()
  ).page
  const b = (
    await (
      await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Two', markdown: 'y' }))
    ).json()
  ).page

  const first = await (await H.metrics.GET(req(`pages/graph/metrics?${scope}`))).json()
  expect(first.cached).toBe(false)
  const second = await (await H.metrics.GET(req(`pages/graph/metrics?${scope}`))).json()
  expect(second.cached).toBe(true)
  expect(second.metrics).toEqual(first.metrics)

  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: `Link to [[${b.id}]]` }),
    ctx(a.id),
  )
  const third = await (await H.metrics.GET(req(`pages/graph/metrics?${scope}`))).json()
  expect(third.cached).toBe(false)
  expect(third.metrics.links).toBeGreaterThan(first.metrics.links as number)
})
