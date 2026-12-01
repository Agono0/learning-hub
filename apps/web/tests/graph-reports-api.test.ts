/**
 * The four graph reports the insight cards point at (spec 05 KNW-202 to KNW-205): each route
 * answers with the stored graph, so a card link never lands on a 404.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphreports-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  bridges: typeof import('@/server/handlers/pages/graph/bridges/route')
  orphans: typeof import('@/server/handlers/pages/graph/orphans/route')
  pairs: typeof import('@/server/handlers/pages/graph/pairs/route')
  broken: typeof import('@/server/handlers/pages/graph/broken-links/route')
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
    bridges: await import('@/server/handlers/pages/graph/bridges/route'),
    orphans: await import('@/server/handlers/pages/graph/orphans/route'),
    pairs: await import('@/server/handlers/pages/graph/pairs/route'),
    broken: await import('@/server/handlers/pages/graph/broken-links/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'One' }))).json())
      .page
  const a = await make('Alpha')
  const b = await make('Beta')
  const lonely = await make('Lonely')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: `Link to [[${b.id}]] and [[gone]]` }),
    ctx(a.id),
  )
  return { scope, a, b, lonely }
}

it('lists the pages with no links', async () => {
  const { scope, lonely } = await setup('Orphans')
  const body = await (await H.orphans.GET(req(`pages/graph/orphans?${scope}`))).json()
  expect(body.kind).toBe('orphans')
  expect(body.rows.map((r: { id: string }) => r.id)).toContain(lonely.id)
  expect(body.total).toBeGreaterThanOrEqual(1)
})

it('lists the pages with broken links and how many each has', async () => {
  const { scope, a } = await setup('Broken')
  const body = await (await H.broken.GET(req(`pages/graph/broken-links?${scope}`))).json()
  expect(body.kind).toBe('broken-links')
  expect(body.rows).toEqual([expect.objectContaining({ id: a.id, count: 1 })])
})

it('answers the bridge report with the too-small marker on a small graph', async () => {
  const { scope } = await setup('Bridges')
  const body = await (await H.bridges.GET(req(`pages/graph/bridges?${scope}`))).json()
  expect(body.tooSmall).toBe(true)
  expect(body.minPages).toBe(10)
})

it('answers the pair report, empty when no two pages share a neighbour', async () => {
  const { scope } = await setup('Pairs')
  const body = await (await H.pairs.GET(req(`pages/graph/pairs?${scope}`))).json()
  expect(body.kind).toBe('pairs')
  expect(Array.isArray(body.rows)).toBe(true)
  expect(body.capped).toBe(false)
})
