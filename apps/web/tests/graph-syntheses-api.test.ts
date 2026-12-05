/**
 * Cross domain synthesis suggestions (spec 05 KNW-207): pairs from different clusters that share
 * neighbours, the shared pages with their link types, a dismissal that keeps the pair quiet, and an
 * accept that writes the link only when the pair was actually offered.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'synthesis-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  syntheses: typeof import('@/server/handlers/pages/graph/syntheses/route')
  links: typeof import('@/server/handlers/pages/[id]/links/route')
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
    syntheses: await import('@/server/handlers/pages/graph/syntheses/route'),
    links: await import('@/server/handlers/pages/[id]/links/route'),
  }
})

/** Two pages in different clusters that both link to one middle page. */
async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, parentId?: string) =>
    (
      await (
        await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'One', parentId }))
      ).json()
    ).page
  const write = async (id: string, markdown: string) =>
    H.detail.PATCH(req(`pages/${id}?${scope}`, 'PATCH', { markdown }), ctx(id))
  // Two top level folders, so a pair across them is cross domain even in one cluster.
  const left = await make('Left')
  const right = await make('Right')
  const a = await make('Alpha', left.id)
  const a2 = await make('Alpha two', left.id)
  const b = await make('Beta', right.id)
  const b2 = await make('Beta two', right.id)
  const middle = await make('Middle')
  await write(a.id, `See [[${a2.id}]] and [[${middle.id}]]`)
  await write(a2.id, `See [[${a.id}]] and [[${middle.id}]]`)
  await write(b.id, `See [[${b2.id}]] and [[${middle.id}]]`)
  await write(b2.id, `See [[${b.id}]] and [[${middle.id}]]`)
  await write(middle.id, `See [[${a.id}]] and [[${b.id}]]`)
  return { scope, a, a2, b, b2, middle, write }
}

it('suggests a pair from different clusters and names the pages they share', async () => {
  const { scope, a, b } = await setup('Pairs')
  const body = await (await H.syntheses.GET(req(`pages/graph/syntheses?${scope}`))).json()
  const pair = body.rows.find(
    (row: { from: { id: string }; to: { id: string } }) =>
      (row.from.id === a.id && row.to.id === b.id) || (row.from.id === b.id && row.to.id === a.id),
  )
  expect(pair).toBeTruthy()
  expect(pair.sharedCount).toBe(pair.shared.length)
  expect(pair.shared[0]).toEqual({
    id: expect.any(String),
    title: expect.any(String),
    fromType: null,
    toType: null,
  })
  expect(body.cap).toBe(10)
})

it('keeps a dismissed pair out of the list', async () => {
  const { scope, a, b } = await setup('Dismiss')
  await H.syntheses.POST(
    req(`pages/graph/syntheses?${scope}`, 'POST', {
      action: 'dismiss',
      from: a.id,
      to: b.id,
    }),
  )
  const body = await (await H.syntheses.GET(req(`pages/graph/syntheses?${scope}`))).json()
  const still = body.rows.some(
    (row: { from: { id: string }; to: { id: string } }) =>
      (row.from.id === a.id && row.to.id === b.id) || (row.from.id === b.id && row.to.id === a.id),
  )
  expect(still).toBe(false)
})

it('accepts an offered pair by writing one related link with its context', async () => {
  const { scope, a, b } = await setup('Accept')
  const before = await (await H.links.GET(req(`pages/${a.id}/links?${scope}`), ctx(a.id))).json()
  expect(before.links.map((l: { targetPageId: string }) => l.targetPageId)).not.toContain(b.id)
  const body = await (
    await H.syntheses.POST(
      req(`pages/graph/syntheses?${scope}`, 'POST', {
        action: 'accept',
        from: a.id,
        to: b.id,
        context: 'Both lean on the same idea',
      }),
    )
  ).json()
  expect(body.accepted).toEqual({ from: a.id, to: b.id })
  expect(body.annotation).toEqual(
    expect.objectContaining({ type: 'related', context: 'Both lean on the same idea' }),
  )
  const after = await (await H.links.GET(req(`pages/${a.id}/links?${scope}`), ctx(a.id))).json()
  expect(after.links.map((l: { targetPageId: string }) => l.targetPageId)).toContain(b.id)
})

it('refuses to accept a pair that is not offered', async () => {
  const { scope, a, a2 } = await setup('Refuse')
  const res = await H.syntheses.POST(
    req(`pages/graph/syntheses?${scope}`, 'POST', { action: 'accept', from: a.id, to: a2.id }),
  )
  expect(res.status).toBe(400)
})
