/**
 * The graph compute cache is per workspace (spec KNW-209 / KNW-1034).
 *
 * The fingerprint that versions a cached computation is built from this workspace's pages and
 * its links. The link table carries no workspace column, so an unfiltered read of it makes every
 * workspace's fingerprint depend on every other workspace's writes: one workspace edits a link
 * and all the others recompute a graph that did not change. These tests hold the scoping and,
 * with it, the claim that the cache is a cache rather than a leak: a workspace's metrics never
 * count another workspace's pages.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphcache-scope-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  metrics: typeof import('@/server/handlers/pages/graph/metrics/route')
  compute: typeof import('@/server/handlers/pages/graph/_compute')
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
    compute: await import('@/server/handlers/pages/graph/_compute'),
  }
})

async function workspaceWithTwoPages(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const a = (
    await (
      await H.pages.POST(req(`pages?${scope}`, 'POST', { title: `${name} One`, markdown: 'x' }))
    ).json()
  ).page
  const b = (
    await (
      await H.pages.POST(req(`pages?${scope}`, 'POST', { title: `${name} Two`, markdown: 'y' }))
    ).json()
  ).page
  return { id: workspace.id as string, scope, a, b }
}

it('another workspace link write leaves this workspace cached', async () => {
  const one = await workspaceWithTwoPages('Scope A')
  const two = await workspaceWithTwoPages('Scope B')

  // Warm A: first request computes, second answers from the cache.
  const first = await (await H.metrics.GET(req(`pages/graph/metrics?${one.scope}`))).json()
  expect(first.cached).toBe(false)
  const warm = await (await H.metrics.GET(req(`pages/graph/metrics?${one.scope}`))).json()
  expect(warm.cached).toBe(true)

  // B writes a link. A's graph did not change, so A's entry is still good.
  const before = H.compute.graphFingerprint(one.id)
  await H.detail.PATCH(
    req(`pages/${two.a.id}?${two.scope}`, 'PATCH', { markdown: `Link to [[${two.b.id}]]` }),
    ctx(two.a.id),
  )
  expect(H.compute.graphFingerprint(one.id)).toBe(before)
  const afterOther = await (await H.metrics.GET(req(`pages/graph/metrics?${one.scope}`))).json()
  expect(afterOther.cached).toBe(true)
  expect(afterOther.metrics).toEqual(first.metrics)

  // B's own graph did change: it misses once, then caches.
  const bMiss = await (await H.metrics.GET(req(`pages/graph/metrics?${two.scope}`))).json()
  expect(bMiss.cached).toBe(false)
  expect(bMiss.metrics.links).toBeGreaterThan(0)
  const bHit = await (await H.metrics.GET(req(`pages/graph/metrics?${two.scope}`))).json()
  expect(bHit.cached).toBe(true)

  // And A still misses after A's own write, so the scoping did not freeze the version.
  const beforeOwn = H.compute.graphFingerprint(one.id)
  await H.detail.PATCH(
    req(`pages/${one.a.id}?${one.scope}`, 'PATCH', { markdown: `Link to [[${one.b.id}]]` }),
    ctx(one.a.id),
  )
  expect(H.compute.graphFingerprint(one.id)).not.toBe(beforeOwn)
  const ownWrite = await (await H.metrics.GET(req(`pages/graph/metrics?${one.scope}`))).json()
  expect(ownWrite.cached).toBe(false)
})

it('a workspace graph counts its own pages only', async () => {
  const one = await workspaceWithTwoPages('Leak A')
  const two = await workspaceWithTwoPages('Leak B')
  await H.detail.PATCH(
    req(`pages/${two.a.id}?${two.scope}`, 'PATCH', { markdown: `Link to [[${two.b.id}]]` }),
    ctx(two.a.id),
  )
  const a = await (await H.metrics.GET(req(`pages/graph/metrics?${one.scope}`))).json()
  const b = await (await H.metrics.GET(req(`pages/graph/metrics?${two.scope}`))).json()
  expect(a.metrics.nodes).toBe(2)
  expect(b.metrics.nodes).toBe(2)
  expect(b.metrics.links).toBeGreaterThan(a.metrics.links as number)
})
