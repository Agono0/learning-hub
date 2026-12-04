/**
 * KNW-182: the relations route reads typed links from both sides. A type written on one page reads
 * as its inverse on the other, a pair that disagrees carries the contradiction warning, and a pair
 * that wrote the same type back is mutual.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'relationsview-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  links: typeof import('@/server/handlers/pages/[id]/links/route')
  annotations: typeof import('@/server/handlers/pages/[id]/link-annotations/route')
  view: typeof import('@/server/handlers/pages/[id]/relations-view/route')
  pins: typeof import('@/server/handlers/pages/[id]/relations/route')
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
    links: await import('@/server/handlers/pages/[id]/links/route'),
    annotations: await import('@/server/handlers/pages/[id]/link-annotations/route'),
    view: await import('@/server/handlers/pages/[id]/relations-view/route'),
    pins: await import('@/server/handlers/pages/[id]/relations/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const a = await make('Alpha', 'Body')
  const b = await make('Beta', 'See [[Alpha]]')
  return { scope, a, b }
}

async function typeFirstLink(scope: string, pageId: string, type: string) {
  const { links } = await (
    await H.links.GET(req(`pages/${pageId}/links?${scope}`), ctx(pageId))
  ).json()
  const link = links[0]
  const res = await H.annotations.PATCH(
    req(`pages/${pageId}/link-annotations?${scope}`, 'PATCH', {
      sourceBlockId: link.sourceBlockId,
      occurrence: link.occurrence,
      targetPageId: link.targetPageId,
      type,
    }),
    ctx(pageId),
  )
  expect(res.status).toBe(200)
}

const read = async (scope: string, id: string) =>
  (await (await H.view.GET(req(`pages/${id}/relations-view?${scope}`), ctx(id))).json()) as {
    rows: {
      otherId: string
      otherTitle: string | null
      direction: string
      type: string
      labelKey: string
      mutual: boolean
      warning: string | null
    }[]
    mutualPairs: number
  }

it('reads the other side as the inverse, with the other page title', async () => {
  const { scope, a, b } = await setup('Relations inverse')
  await typeFirstLink(scope, b.id, 'supports')
  const onTarget = await read(scope, a.id)
  expect(onTarget.rows).toHaveLength(1)
  expect(onTarget.rows[0]).toMatchObject({
    otherId: b.id,
    otherTitle: 'Beta',
    direction: 'in',
    labelKey: 'link.inverse.supports',
  })
  const onSource = await read(scope, b.id)
  expect(onSource.rows[0]).toMatchObject({ direction: 'out', labelKey: 'link.type.supports' })
})

it('marks a pair that wrote the same type back as mutual', async () => {
  const { scope, a, b } = await setup('Relations mutual')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: 'See [[Beta]]' }),
    ctx(a.id),
  )
  await typeFirstLink(scope, b.id, 'supports')
  await typeFirstLink(scope, a.id, 'supports')
  const view = await read(scope, a.id)
  expect(view.mutualPairs).toBe(1)
  expect(view.rows.find((r) => r.direction === 'out')?.mutual).toBe(true)
})

it('warns when one page contradicts and the other says something else back', async () => {
  const { scope, a, b } = await setup('Relations contradiction')
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: 'See [[Beta]]' }),
    ctx(a.id),
  )
  await typeFirstLink(scope, a.id, 'contradicts')
  await typeFirstLink(scope, b.id, 'supports')
  const view = await read(scope, a.id)
  expect(view.rows.some((r) => r.warning === 'contradiction')).toBe(true)
})

it('lists a pinned page as a stored relation edge on both pages, and drops it on unpin', async () => {
  const { scope, a, b } = await setup('Relations pinned')
  const pin = await H.pins.POST(
    req(`pages/${a.id}/relations?${scope}`, 'POST', { otherId: b.id }),
    ctx(a.id),
  )
  expect(pin.status).toBe(201)
  const read = async (id: string) =>
    (await (await H.view.GET(req(`pages/${id}/relations-view?${scope}`), ctx(id))).json()) as {
      edges: { otherId: string; otherTitle: string | null; direction: string; dimmed: boolean }[]
    }
  expect((await read(a.id)).edges).toEqual([
    { otherId: b.id, otherTitle: 'Beta', propertyName: 'pinned', direction: 'both', dimmed: false },
  ])
  expect((await read(b.id)).edges[0]).toMatchObject({ otherId: a.id, direction: 'both' })
  const gone = await H.pins.DELETE(
    req(`pages/${a.id}/relations?${scope}&otherId=${b.id}`, 'DELETE'),
    ctx(a.id),
  )
  expect(gone.status).toBe(200)
  expect((await read(a.id)).edges).toEqual([])
})
