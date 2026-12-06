/**
 * Compute-cache wiring (spec KNW-209): the metrics route answers a repeat
 * request on an unchanged graph from the cache, a link write in the same
 * workspace misses it, and a write in another workspace leaves it alone.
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

it('keeps a workspace cache entry when another workspace writes a link', async () => {
  const makeWorkspace = async (name: string) => {
    const { workspace } = await (
      await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
    ).json()
    return `workspaceId=${workspace.id}`
  }
  const makePage = async (scope: string, title: string, markdown: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page

  const quiet = await makeWorkspace('Quiet')
  await makePage(quiet, 'One', 'x')
  await makePage(quiet, 'Two', 'y')
  const cold = await (await H.metrics.GET(req(`pages/graph/metrics?${quiet}`))).json()
  expect(cold.cached).toBe(false)
  const warm = await (await H.metrics.GET(req(`pages/graph/metrics?${quiet}`))).json()
  expect(warm.cached).toBe(true)

  // A link write in a different workspace: nothing in this workspace's stored graph changes.
  const busy = await makeWorkspace('Busy')
  const from = await makePage(busy, 'Three', 'z')
  const to = await makePage(busy, 'Four', 'w')
  await H.detail.PATCH(
    req(`pages/${from.id}?${busy}`, 'PATCH', { markdown: `Link to [[${to.id}]]` }),
    ctx(from.id),
  )

  // The fingerprint reads this workspace's rows only, so that write is invisible here. When it
  // read every workspace's links, this answered from a fresh computation instead of the cache.
  const afterOther = await (await H.metrics.GET(req(`pages/graph/metrics?${quiet}`))).json()
  expect(afterOther.cached).toBe(true)
  expect(afterOther.metrics).toEqual(warm.metrics)
  expect(afterOther.metrics.nodes).toBe(2)
  expect(afterOther.metrics.connections).toBe(0)

  // The same write still misses the cache of the workspace it happened in.
  const busyFirst = await (await H.metrics.GET(req(`pages/graph/metrics?${busy}`))).json()
  expect(busyFirst.cached).toBe(false)
  const busySecond = await (await H.metrics.GET(req(`pages/graph/metrics?${busy}`))).json()
  expect(busySecond.cached).toBe(true)
})
