/**
 * Link types and link context (spec 05 KNW-180, KNW-181): the annotation route stores a type and a
 * context line against the link's position, and the index rebuild on the next page write keeps them.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linktypes-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  links: typeof import('@/server/handlers/pages/[id]/links/route')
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
    links: await import('@/server/handlers/pages/[id]/links/route'),
    annotations: await import('@/server/handlers/pages/[id]/link-annotations/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page: target } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Target', markdown: 'Body' }))
  ).json()
  const { page: source } = await (
    await H.pages.POST(
      req(`pages?${scope}`, 'POST', { title: 'Source', markdown: 'See [[Target]]' }),
    )
  ).json()
  const { links } = await (
    await H.links.GET(req(`pages/${source.id}/links?${scope}`), ctx(source.id))
  ).json()
  return { scope, source, target, link: links[0] }
}

it('stores a type against the link and hands it back', async () => {
  const { scope, source, link } = await setup('Types')
  const res = await H.annotations.PATCH(
    req(`pages/${source.id}/link-annotations?${scope}`, 'PATCH', {
      sourceBlockId: link.sourceBlockId,
      occurrence: link.occurrence,
      targetPageId: link.targetPageId,
      type: 'supports',
    }),
    ctx(source.id),
  )
  expect(res.status).toBe(200)
  const { annotation } = await res.json()
  expect(annotation.type).toBe('supports')
  const { annotations } = await (
    await H.annotations.GET(req(`pages/${source.id}/link-annotations?${scope}`), ctx(source.id))
  ).json()
  expect(annotations).toHaveLength(1)
  expect(annotations[0].type).toBe('supports')
})

it('changes only the field a patch names', async () => {
  const { scope, source, link } = await setup('Merge')
  const base = { sourceBlockId: link.sourceBlockId, occurrence: link.occurrence }
  await H.annotations.PATCH(
    req(`pages/${source.id}/link-annotations?${scope}`, 'PATCH', { ...base, type: 'contradicts' }),
    ctx(source.id),
  )
  const res = await H.annotations.PATCH(
    req(`pages/${source.id}/link-annotations?${scope}`, 'PATCH', {
      ...base,
      context: 'The second paper disagrees',
    }),
    ctx(source.id),
  )
  const { annotation } = await res.json()
  expect(annotation.type).toBe('contradicts')
  expect(annotation.context).toBe('The second paper disagrees')
})

it('refuses a type outside the six and keeps the stored one', async () => {
  const { scope, source, link } = await setup('Unknown')
  const base = { sourceBlockId: link.sourceBlockId, occurrence: link.occurrence }
  await H.annotations.PATCH(
    req(`pages/${source.id}/link-annotations?${scope}`, 'PATCH', { ...base, type: 'refines' }),
    ctx(source.id),
  )
  const res = await H.annotations.PATCH(
    req(`pages/${source.id}/link-annotations?${scope}`, 'PATCH', { ...base, type: 'causes' }),
    ctx(source.id),
  )
  expect(res.status).toBe(400)
  const body = await res.json()
  expect(body.error).toBe('unknown-type')
  expect(body.allowed).toHaveLength(6)
  const { annotations } = await (
    await H.annotations.GET(req(`pages/${source.id}/link-annotations?${scope}`), ctx(source.id))
  ).json()
  expect(annotations[0].type).toBe('refines')
})

it('keeps the annotation when the page is edited and the link index is rebuilt', async () => {
  const { scope, source, link } = await setup('Rebuild')
  const base = { sourceBlockId: link.sourceBlockId, occurrence: link.occurrence }
  await H.annotations.PATCH(
    req(`pages/${source.id}/link-annotations?${scope}`, 'PATCH', {
      ...base,
      type: 'prereq',
      context: 'Read this first',
    }),
    ctx(source.id),
  )
  await H.detail.PATCH(
    req(`pages/${source.id}?${scope}`, 'PATCH', { markdown: 'See [[Target]] and nothing else' }),
    ctx(source.id),
  )
  const { annotations } = await (
    await H.annotations.GET(req(`pages/${source.id}/link-annotations?${scope}`), ctx(source.id))
  ).json()
  expect(annotations).toHaveLength(1)
  expect(annotations[0].type).toBe('prereq')
  expect(annotations[0].context).toBe('Read this first')
})
