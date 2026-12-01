/**
 * What two pages share (spec 05 KNW-203): the pages that link to both with their types, the tags
 * both carry after Arabic normalization, and a bridge suggestion that stays a suggestion until the
 * accept call writes the missing link.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphcommon-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  common: typeof import('@/server/handlers/pages/graph/common/route')
  annotations: typeof import('@/server/handlers/pages/[id]/link-annotations/route')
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
    common: await import('@/server/handlers/pages/graph/common/route'),
    annotations: await import('@/server/handlers/pages/[id]/link-annotations/route'),
    links: await import('@/server/handlers/pages/[id]/links/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown = 'One') =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const write = async (id: string, markdown: string) =>
    H.detail.PATCH(req(`pages/${id}?${scope}`, 'PATCH', { markdown }), ctx(id))
  return { scope, make, write }
}

it('lists the pages that link to both, with the type to each side', async () => {
  const { scope, make, write } = await setup('Shared')
  const a = await make('Alpha')
  const b = await make('Beta')
  const n = await make('Shared neighbour')
  await write(a.id, `See [[${n.id}]]`)
  await write(b.id, `See [[${n.id}]]`)
  await H.annotations.PATCH(
    req(`pages/${a.id}/link-annotations?${scope}`, 'PATCH', {
      sourceBlockId: 'blk',
      occurrence: 0,
      targetPageId: n.id,
      type: 'supports',
    }),
    ctx(a.id),
  )
  await H.annotations.PATCH(
    req(`pages/${b.id}/link-annotations?${scope}`, 'PATCH', {
      sourceBlockId: 'blk',
      occurrence: 0,
      targetPageId: n.id,
      type: 'supports',
    }),
    ctx(b.id),
  )
  const body = await (
    await H.common.GET(req(`pages/graph/common?${scope}&from=${a.id}&to=${b.id}`))
  ).json()
  expect(body.neighbours.total).toBe(1)
  expect(body.neighbours.rows[0]).toEqual(
    expect.objectContaining({
      id: n.id,
      title: 'Shared neighbour',
      fromType: 'supports',
      toType: 'supports',
      strongBridge: true,
    }),
  )
})

it('matches a shared tag written with Arabic diacritics', async () => {
  const { scope, make } = await setup('Tags')
  const a = await make('One', '#مُذاكرة #garden')
  const b = await make('Two', '#مذاكرة')
  const body = await (
    await H.common.GET(req(`pages/graph/common?${scope}&from=${a.id}&to=${b.id}`))
  ).json()
  expect(body.tags.total).toBe(1)
  expect(body.tags.rows[0].key).toBe('مذاكرة')
})

it('names an empty pair instead of a zero table', async () => {
  const { scope, make } = await setup('Empty pair')
  const a = await make('Alone')
  const b = await make('Also alone')
  const body = await (
    await H.common.GET(req(`pages/graph/common?${scope}&from=${a.id}&to=${b.id}`))
  ).json()
  expect(body.neighbours).toEqual({ rows: [], total: 0 })
  expect(body.tags).toEqual({ rows: [], total: 0 })
  expect(body.from.title).toBe('Alone')
})

it('suggests a bridge without writing it, then accepts it as one link with its context', async () => {
  const { scope, make, write } = await setup('Bridge')
  const a = await make('Alpha')
  const b = await make('Beta')
  const b2 = await make('Beta two')
  const m = await make('Middle')
  await write(a.id, `See [[${m.id}]]`)
  await write(b.id, `See [[${b2.id}]]`)
  await write(m.id, `See [[${a.id}]] and [[${b2.id}]]`)
  const before = await (
    await H.common.GET(req(`pages/graph/common?${scope}&from=${a.id}&to=${b.id}`))
  ).json()
  const suggestion = before.bridges.find((row: { id: string }) => row.id === m.id)
  expect(suggestion).toEqual(
    expect.objectContaining({ id: m.id, title: 'Middle', linksTo: 'from' }),
  )
  const untouched = await (await H.links.GET(req(`pages/${m.id}/links?${scope}`), ctx(m.id))).json()
  expect(untouched.links.map((l: { targetPageId: string }) => l.targetPageId)).not.toContain(b.id)

  const accepted = await (
    await H.common.POST(
      req(`pages/graph/common?${scope}`, 'POST', {
        from: a.id,
        to: b.id,
        bridge: m.id,
        context: 'Suggested bridge',
      }),
    )
  ).json()
  expect(accepted.page).toEqual({ id: m.id, title: 'Middle' })
  expect(accepted.annotation.context).toBe('Suggested bridge')
  const after = await (await H.links.GET(req(`pages/${m.id}/links?${scope}`), ctx(m.id))).json()
  expect(after.links.map((l: { targetPageId: string }) => l.targetPageId)).toContain(b.id)
})

it('refuses to accept a page that is not a suggestion for the pair', async () => {
  const { scope, make, write } = await setup('Refuse')
  const a = await make('Alpha')
  const b = await make('Beta')
  const stranger = await make('Stranger')
  await write(a.id, `See [[${stranger.id}]]`)
  const res = await H.common.POST(
    req(`pages/graph/common?${scope}`, 'POST', { from: a.id, to: b.id, bridge: stranger.id }),
  )
  expect(res.status).toBe(400)
})
