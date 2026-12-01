/**
 * Graph history routes (spec 05.23 KNW-370..374): the graph at a date,
 * growth stats with CSV, and clusters at a date, all over the link event
 * log on a real database.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphhist-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  at: typeof import('@/server/handlers/graph/history/at/route')
  stats: typeof import('@/server/handlers/graph/history/stats/route')
  clusters: typeof import('@/server/handlers/graph/history/clusters/route')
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
    at: await import('@/server/handlers/graph/history/at/route'),
    stats: await import('@/server/handlers/graph/history/stats/route'),
    clusters: await import('@/server/handlers/graph/history/clusters/route'),
  }
})

async function setup() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'History' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const a = await make('Hub', 'start')
  const b = await make('Leaf one', 'body')
  const c = await make('Leaf two', 'body')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: `[[${b.id}]] and [[${c.id}]]` }),
    ctx(a.id),
  )
  return { workspace, scope, a, b, c }
}

it('rebuilds the graph at a date from the backfilled log', async () => {
  const { scope } = await setup()
  const now = Date.now()
  const res = await H.at.GET(req(`graph/history/at?${scope}&date=${now}`))
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.nodes.length).toBeGreaterThanOrEqual(3)
  expect(body.links.length).toBe(2)
  // History before the log start is marked incomplete (KNW-371 rule 8).
  const past = await (await H.at.GET(req(`graph/history/at?${scope}&date=2020-01-01`))).json()
  expect(past.incomplete).toBe(true)
  expect(past.links).toEqual([])
  const bad = await H.at.GET(req(`graph/history/at?${scope}&date=nope`))
  expect(bad.status).toBe(400)
})

it('serves the growth stats and the CSV export (KNW-373)', async () => {
  const { scope } = await setup()
  const body = await (await H.stats.GET(req(`graph/history/stats?${scope}`))).json()
  expect(body.points).toHaveLength(24)
  const latest = body.points[body.points.length - 1]
  expect(latest.links).toBe(2)
  expect(latest.pages).toBe(3)
  const csvRes = await H.stats.GET(req(`graph/history/stats?${scope}&format=csv`))
  expect(csvRes.headers.get('content-type')).toContain('text/csv')
  const csv = await csvRes.text()
  expect(csv.split('\n')[0]).toContain('month,pages,links')
})

it('clusters the graph at a date with the fixed seed (KNW-374)', async () => {
  const { scope } = await setup()
  const body = await (
    await H.clusters.GET(req(`graph/history/clusters?${scope}&date=${Date.now()}`))
  ).json()
  expect(body.seed).toBe(42)
  expect(Array.isArray(body.clusters)).toBe(true)
  const total = body.clusters.reduce(
    (n: number, c: { pageIds: string[] }) => n + c.pageIds.length,
    0,
  )
  expect(total).toBe(3)
  // A 3-page cluster carries a label; smaller ones do not (rules 4-5).
  for (const c of body.clusters) {
    if (c.pageIds.length >= 3) expect(typeof c.label).toBe('string')
    else expect(c.label).toBeNull()
  }
})
