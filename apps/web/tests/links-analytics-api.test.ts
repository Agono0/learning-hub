/**
 * Link analytics routes (spec 05 KNW-160, KNW-161, KNW-310, KNW-311, KNW-362). Each route runs with
 * the owner session and answers 401 without one. The workspace comes from the query string and the
 * owner from the session, never from a body.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linkstats-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  stats: typeof import('@/server/handlers/links/stats/route')
  vault: typeof import('@/server/handlers/links/stats/vault/route')
  backlinks: typeof import('@/server/handlers/links/backlinks/route')
  health: typeof import('@/server/handlers/links/health/route')
  query: typeof import('@/server/handlers/links/query/route')
  common: typeof import('@/server/handlers/links/common/route')
  scan: typeof import('@/server/handlers/pages/[id]/mentions/scan/route')
  ignore: typeof import('@/server/handlers/mentions/ignore/route')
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
    stats: await import('@/server/handlers/links/stats/route'),
    vault: await import('@/server/handlers/links/stats/vault/route'),
    backlinks: await import('@/server/handlers/links/backlinks/route'),
    health: await import('@/server/handlers/links/health/route'),
    query: await import('@/server/handlers/links/query/route'),
    common: await import('@/server/handlers/links/common/route'),
    scan: await import('@/server/handlers/pages/[id]/mentions/scan/route'),
    ignore: await import('@/server/handlers/mentions/ignore/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown = 'One') =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const hub = await make('Hub')
  const a = await make('Alpha')
  const b = await make('Beta')
  const lonely = await make('Lonely')
  const link = (to: { id: string }) => `[[${to.id}]]`
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', {
      markdown: `${link(hub)} ${link(b)} ${link(b)} [[gone]]`,
    }),
    ctx(a.id),
  )
  await H.detail.PATCH(req(`pages/${b.id}?${scope}`, 'PATCH', { markdown: link(hub) }), ctx(b.id))
  return { scope, workspaceId: workspace.id as string, hub, a, b, lonely }
}

const GETS: [string, (m: typeof H) => (r: Request) => Promise<Response>, string][] = [
  ['stats', (m) => m.stats.GET, 'links/stats'],
  ['vault stats', (m) => m.vault.GET, 'links/stats/vault'],
  ['backlinks', (m) => m.backlinks.GET, 'links/backlinks'],
  ['health', (m) => m.health.GET, 'links/health'],
  ['query', (m) => m.query.GET, 'links/query'],
  ['common', (m) => m.common.GET, 'links/common'],
]

it.each(GETS)('%s answers 401 without an owner session', async (_name, pick, path) => {
  const { scope, a } = await setup(`Auth ${path}`)
  const res = await pick(H)(
    req(`${path}?${scope}&pageId=${a.id}&a=${a.id}&b=${a.id}`, 'GET', undefined, {}),
  )
  expect(res.status).toBe(401)
})

it('answers 401 without a session on the two POST routes', async () => {
  const { scope, a, b } = await setup('Auth posts')
  expect(
    (
      await H.scan.POST(
        req(`pages/${a.id}/mentions/scan?${scope}`, 'POST', undefined, {}),
        ctx(a.id),
      )
    ).status,
  ).toBe(401)
  const res = await H.ignore.POST(
    req(
      `mentions/ignore?${scope}`,
      'POST',
      { sourcePageId: a.id, targetPageId: b.id, scope: 'target' },
      {},
    ),
  )
  expect(res.status).toBe(401)
})

it('counts distinct sources and raw links for a page', async () => {
  const { scope, a, b, hub } = await setup('Stats')
  const s = (await (await H.stats.GET(req(`links/stats?${scope}&pageId=${b.id}`))).json()).stats
  expect(s.inDegree).toBe(1)
  expect(s.rawIn).toBe(2)
  const out = (await (await H.stats.GET(req(`links/stats?${scope}&pageId=${a.id}`))).json()).stats
  expect(out.outByState.unresolved).toBe(1)
  expect(out.outByState.resolved).toBe(3)
  const hubStats = (await (await H.stats.GET(req(`links/stats?${scope}&pageId=${hub.id}`))).json())
    .stats
  expect(hubStats.inDegree).toBe(2)
})

it('404s for an unknown page and 400s for a missing pageId or workspace', async () => {
  const { scope } = await setup('Stats errors')
  expect((await H.stats.GET(req(`links/stats?${scope}&pageId=nope`))).status).toBe(404)
  expect((await H.stats.GET(req(`links/stats?${scope}`))).status).toBe(400)
  expect((await H.stats.GET(req('links/stats?pageId=x'))).status).toBe(400)
})

it('reports the vault with orphans, a computed time and a stale marker after a refresh', async () => {
  const { scope, lonely } = await setup('Vault')
  const first = await (await H.vault.GET(req(`links/stats/vault?${scope}`))).json()
  expect(first.stats.orphans.map((o: { id: string }) => o.id)).toContain(lonely.id)
  expect(first.stats.byState.unresolved).toBe(1)
  expect(typeof first.computedAt).toBe('number')
  const cached = await (await H.vault.GET(req(`links/stats/vault?${scope}`))).json()
  expect(cached.fromCache).toBe(true)
  const fresh = await (await H.vault.GET(req(`links/stats/vault?${scope}&refresh=1`))).json()
  expect(fresh.fromCache).toBe(false)
  expect(fresh.stale).toBe(false)
})

it('lists backlinks grouped by source with the true total', async () => {
  const { scope, b, a } = await setup('Backlinks')
  const body = await (await H.backlinks.GET(req(`links/backlinks?${scope}&pageId=${b.id}`))).json()
  expect(body.total).toBe(1)
  expect(body.rawTotal).toBe(2)
  expect(body.items[0]).toMatchObject({ sourcePageId: a.id, links: 2 })
  expect(
    (await H.backlinks.GET(req(`links/backlinks?${scope}&pageId=${b.id}&limit=0`))).status,
  ).toBe(400)
})

it('answers graph queries and rejects a bad depth or direction', async () => {
  const { scope, a, hub, b } = await setup('Query')
  const out = await (
    await H.query.GET(req(`links/query?${scope}&pageId=${a.id}&direction=out&depth=2`))
  ).json()
  const byId = Object.fromEntries(
    out.nodes.map((n: { pageId: string; paths: number }) => [n.pageId, n.paths]),
  )
  expect(Object.keys(byId).sort()).toEqual([b.id, hub.id].sort())
  expect(out.titles[hub.id]).toBe('Hub')
  expect((await H.query.GET(req(`links/query?${scope}&pageId=${a.id}&depth=9`))).status).toBe(400)
  expect((await H.query.GET(req(`links/query?${scope}&pageId=${a.id}&direction=up`))).status).toBe(
    400,
  )
  expect((await H.query.GET(req(`links/query?${scope}&pageId=nope`))).status).toBe(404)
  const common = await (await H.common.GET(req(`links/common?${scope}&a=${a.id}&b=${b.id}`))).json()
  expect(common.common.map((c: { pageId: string }) => c.pageId)).toEqual([hub.id])
})

it('reports health thresholds and the page with broken links', async () => {
  const { scope, a } = await setup('Health')
  const { report } = await (await H.health.GET(req(`links/health?${scope}`))).json()
  expect(report.thresholds.longListAbove).toBe(200)
  expect(report.unresolved).toEqual([expect.objectContaining({ pageId: a.id, count: 1 })])
})

it('scans a page for unlinked mentions and remembers an ignore', async () => {
  const { scope, workspaceId, b, lonely } = await setup('Mentions')
  const { detail } = H
  await detail.PATCH(
    req(`pages/${b.id}?${scope}`, 'PATCH', { markdown: 'I should write about Lonely things' }),
    ctx(b.id),
  )
  const first = await (
    await H.scan.POST(req(`pages/${b.id}/mentions/scan?${scope}`, 'POST'), ctx(b.id))
  ).json()
  expect(first.findings.map((f: { match: string }) => f.match)).toContain('Lonely')
  const hit = first.findings.find((f: { match: string }) => f.match === 'Lonely')
  expect(hit.candidates).toEqual([{ pageId: lonely.id, title: 'Lonely' }])
  const ignored = await H.ignore.POST(
    req(`mentions/ignore?${scope}`, 'POST', {
      sourcePageId: b.id,
      targetPageId: lonely.id,
      scope: 'target',
    }),
  )
  expect(ignored.status).toBe(200)
  expect((await ignored.json()).created).toBe(true)
  const again = await (
    await H.scan.POST(req(`pages/${b.id}/mentions/scan?${scope}`, 'POST'), ctx(b.id))
  ).json()
  expect(again.findings.map((f: { match: string }) => f.match)).not.toContain('Lonely')
  expect(again.ignored).toBeGreaterThanOrEqual(1)
  expect(workspaceId).toBeTruthy()
})

it('rejects an ignore that smuggles an owner field or misses the matched text', async () => {
  const { scope, a, b } = await setup('Ignore errors')
  const withOwner = await H.ignore.POST(
    req(`mentions/ignore?${scope}`, 'POST', {
      sourcePageId: a.id,
      targetPageId: b.id,
      scope: 'target',
      actorId: 'x',
    }),
  )
  expect(withOwner.status).toBe(400)
  const noText = await H.ignore.POST(
    req(`mentions/ignore?${scope}`, 'POST', {
      sourcePageId: a.id,
      targetPageId: b.id,
      scope: 'match',
    }),
  )
  expect(noText.status).toBe(400)
  const unknown = await H.ignore.POST(
    req(`mentions/ignore?${scope}`, 'POST', {
      sourcePageId: a.id,
      targetPageId: 'nope',
      scope: 'target',
    }),
  )
  expect(unknown.status).toBe(404)
})
