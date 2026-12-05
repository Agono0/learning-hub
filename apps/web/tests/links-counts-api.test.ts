/**
 * Link counters route (spec 05 KNW-700, KNW-701, KNW-702). Runs with the owner session and answers
 * 401 without one; counts are distinct live pages and carry no titles.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linkcounts-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  counts: typeof import('@/server/handlers/links/counts/route')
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
    counts: await import('@/server/handlers/links/counts/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown = 'One') =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  return { scope, make }
}

it('answers 401 without an owner session', async () => {
  const { scope } = await setup('Auth')
  expect(
    (await H.counts.GET(req(`links/counts?${scope}&ids=x`, 'GET', undefined, {}))).status,
  ).toBe(401)
})

it('counts distinct source and target pages and leaves self links out', async () => {
  const { scope, make } = await setup('Counts')
  const hub = await make('Hub')
  const a = await make('Alpha')
  const b = await make('Beta')
  for (const p of [a, b]) {
    await H.detail.PATCH(
      req(`pages/${p.id}?${scope}`, 'PATCH', { markdown: 'See [[Hub]] and [[Hub]] again' }),
      ctx(p.id),
    )
  }
  await H.detail.PATCH(
    req(`pages/${hub.id}?${scope}`, 'PATCH', { markdown: 'Me [[Hub]] and [[Alpha]]' }),
    ctx(hub.id),
  )
  const res = await H.counts.GET(req(`links/counts?${scope}&ids=${hub.id},${a.id},unknown`))
  expect(res.status).toBe(200)
  const { counts } = await res.json()
  expect(counts.map((c: { pageId: string }) => c.pageId)).toEqual([hub.id, a.id, 'unknown'])
  expect(counts[0]).toMatchObject({ in: 2, out: 1 })
  expect(counts[1]).toMatchObject({ in: 1, out: 1 })
  expect(counts[2]).toMatchObject({ in: 0, out: 0 })
  expect(JSON.stringify(counts)).not.toContain('Hub')
})

it('400s for missing, empty or too many ids', async () => {
  const { scope } = await setup('Bad')
  expect((await H.counts.GET(req(`links/counts?${scope}`))).status).toBe(400)
  expect((await H.counts.GET(req(`links/counts?${scope}&ids=,,`))).status).toBe(400)
  const many = Array.from({ length: 201 }, (_, i) => `p${i}`).join(',')
  expect((await H.counts.GET(req(`links/counts?${scope}&ids=${many}`))).status).toBe(400)
  expect((await H.counts.GET(req(`links/counts?ids=a`))).status).toBe(400)
})
