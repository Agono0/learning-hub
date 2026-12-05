/**
 * Local graph filter bar (spec 05.47 KNW-602) over the real route and a real
 * database: tag, type and day range narrow the neighbourhood, non-matching
 * notes are dimmed rather than removed, the answer carries the match count,
 * the filter round-trips through the URL, and an invalid value is a 400 with
 * one problem per value. The owner-session rule is asserted first: no session
 * is a 401, not an empty graph.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'localgraphfilter-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  local: typeof import('@/server/handlers/graph/local/route')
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

const anon = (path: string) =>
  new Request(`http://localhost/api/${path}`, {
    headers: { origin: 'http://localhost' },
  })

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    local: await import('@/server/handlers/graph/local/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const a = await make('Alpha', 'start')
  const b = await make('Beta', 'middle')
  const c = await make('Gamma', 'end')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: `Link to [[${b.id}]]` }),
    ctx(a.id),
  )
  await H.detail.PATCH(
    req(`pages/${b.id}?${scope}`, 'PATCH', { markdown: `Link to [[${c.id}]]` }),
    ctx(b.id),
  )
  return { scope, a, b, c }
}

it('refuses the local graph with no session', async () => {
  const res = await H.local.GET(anon('graph/local?workspaceId=w&noteId=n'))
  expect(res.status).toBe(401)
})

it('keeps every note and dims none when no filter is set', async () => {
  const { scope, a, b, c } = await setup('Filter none')
  const res = await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&depth=1`))
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.nodes.map((n: { id: string }) => n.id).sort()).toEqual([a.id, b.id, c.id].sort())
  expect(body.nodes.every((n: { dimmed: boolean }) => n.dimmed === false)).toBe(true)
  expect(body.matchCount).toBe(3)
  expect(body.total).toBe(3)
  expect(body.filterQuery).toBe('')
})

it('dims non-matching notes instead of removing them, and counts the matches', async () => {
  const { scope, a, b, c } = await setup('Filter type')
  const body = await (
    await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&depth=1&type=database`))
  ).json()
  expect(body.nodes.map((n: { id: string }) => n.id).sort()).toEqual([a.id, b.id, c.id].sort())
  expect(body.edges.length).toBeGreaterThan(0)
  expect(body.matchCount).toBe(0)
  // The focus stays visible as the anchor; the neighbours dim.
  const focus = body.nodes.find((n: { id: string }) => n.id === b.id)
  expect(focus.dimmed).toBe(false)
  expect(body.nodes.filter((n: { dimmed: boolean }) => n.dimmed).length).toBe(2)
})

it('matches every note of type doc, and carries the pinned filter back in the URL', async () => {
  const { scope, b } = await setup('Filter doc')
  const body = await (
    await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&depth=1&type=doc&pinned=1`))
  ).json()
  expect(body.matchCount).toBe(body.total)
  expect(body.filter.pinned).toBe(true)
  expect(body.filterQuery).toContain('type=doc')
  expect(body.filterQuery).toContain('pinned=1')
})

it('refuses an over-long tag, an unknown type and a reversed day range', async () => {
  const { scope, b } = await setup('Filter errors')
  const longTag = 'x'.repeat(65)
  const badTag = await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&tag=${longTag}`))
  expect(badTag.status).toBe(400)
  expect((await badTag.json()).problems[0].problem).toBe('bad-tag')

  const badType = await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&type=canvas`))
  expect(badType.status).toBe(400)
  expect((await badType.json()).problems[0].problem).toBe('bad-type')

  const badRange = await H.local.GET(
    req(`graph/local?${scope}&noteId=${b.id}&from=2026-02-01&to=2026-01-01`),
  )
  expect(badRange.status).toBe(400)
  expect((await badRange.json()).problems[0].problem).toBe('empty-range')

  const badDate = await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&from=01-02-2026`))
  expect(badDate.status).toBe(400)
  expect((await badDate.json()).problems[0].problem).toBe('bad-date')
})

it('filters by day range on the update time, inclusive at both ends', async () => {
  const { scope, b } = await setup('Filter dates')
  const today = new Date().toISOString().slice(0, 10)
  const body = await (
    await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&depth=1&from=${today}&to=${today}`))
  ).json()
  expect(body.matchCount).toBe(body.total)
  const past = await (
    await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&depth=1&to=2000-01-01`))
  ).json()
  expect(past.matchCount).toBe(0)
})
