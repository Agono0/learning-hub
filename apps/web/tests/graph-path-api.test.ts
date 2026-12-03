/**
 * The path between two pages (spec 05 KNW-202): the route names the chain, says when a step was
 * followed against its direction, carries the link type when the link has one, and answers the
 * same-page and not-connected pairs in words rather than an empty list. It also refuses a
 * workspace the caller is not in, before it reads a single row.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphpath-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  path: typeof import('@/server/handlers/pages/graph/path/route')
  annotations: typeof import('@/server/handlers/pages/[id]/link-annotations/route')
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
    path: await import('@/server/handlers/pages/graph/path/route'),
    annotations: await import('@/server/handlers/pages/[id]/link-annotations/route'),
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
  const c = await make('Gamma')
  const lonely = await make('Lonely')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: `See [[${b.id}]]` }),
    ctx(a.id),
  )
  await H.detail.PATCH(
    req(`pages/${b.id}?${scope}`, 'PATCH', { markdown: `Then [[${c.id}]]` }),
    ctx(b.id),
  )
  return { scope, workspace, a, b, c, lonely }
}

it('names the chain between two pages, with both titles on each step', async () => {
  const { scope, a, c } = await setup('Path')
  const body = await (
    await H.path.GET(req(`pages/graph/path?${scope}&from=${a.id}&to=${c.id}`))
  ).json()
  expect(body.result.kind).toBe('path')
  expect(body.result.length).toBe(2)
  expect(body.result.steps).toEqual([
    expect.objectContaining({ from: a.id, toTitle: 'Beta', reversed: false }),
    expect.objectContaining({ toTitle: 'Gamma', reversed: false }),
  ])
  expect(body.from).toEqual({ id: a.id, title: 'Alpha' })
  expect(body.to.title).toBe('Gamma')
})

it('refuses a chain that only exists against the link direction', async () => {
  const { scope, a, c } = await setup('Directed')
  const back = await (
    await H.path.GET(req(`pages/graph/path?${scope}&from=${c.id}&to=${a.id}&directed=1`))
  ).json()
  expect(back.result.kind).toBe('not-connected')
  const loose = await (
    await H.path.GET(req(`pages/graph/path?${scope}&from=${c.id}&to=${a.id}&directed=0`))
  ).json()
  expect(loose.result.kind).toBe('path')
  expect(loose.result.steps.every((step: { reversed: boolean }) => step.reversed)).toBe(true)
})

it('says so when both ends are the same page', async () => {
  const { scope, a } = await setup('Same')
  const body = await (
    await H.path.GET(req(`pages/graph/path?${scope}&from=${a.id}&to=${a.id}`))
  ).json()
  expect(body.result.kind).toBe('same-page')
})

it('says so when the two pages are not connected', async () => {
  const { scope, a, lonely } = await setup('Loose')
  const body = await (
    await H.path.GET(req(`pages/graph/path?${scope}&from=${a.id}&to=${lonely.id}`))
  ).json()
  expect(body.result.kind).toBe('not-connected')
  expect(body.to.title).toBe('Lonely')
})

it('carries the link type on the step whose link has one', async () => {
  const { scope, a, b, c } = await setup('Typed')
  await H.annotations.PATCH(
    req(`pages/${b.id}/link-annotations?${scope}`, 'PATCH', {
      sourceBlockId: 'block-1',
      occurrence: 0,
      targetPageId: c.id,
      type: 'prereq',
    }),
    ctx(b.id),
  )
  const body = await (
    await H.path.GET(req(`pages/graph/path?${scope}&from=${a.id}&to=${c.id}`))
  ).json()
  expect(body.result.steps[0].type).toBeNull()
  expect(body.result.steps[1].type).toBe('prereq')
})

it('answers 404 when one end is not a page in this workspace', async () => {
  const { scope, a } = await setup('Missing')
  const res = await H.path.GET(req(`pages/graph/path?${scope}&from=${a.id}&to=page-nope`))
  expect(res.status).toBe(404)
})

it('refuses a workspace the caller is not in, and one it never named', async () => {
  const { a, c } = await setup('Outside')
  const outside = await H.path.GET(
    req(`pages/graph/path?workspaceId=00000000000000000000000009&from=${a.id}&to=${c.id}`),
  )
  expect(outside.status).toBe(403)
  const unscoped = await H.path.GET(req(`pages/graph/path?from=${a.id}&to=${c.id}`))
  expect(unscoped.status).toBe(400)
})
