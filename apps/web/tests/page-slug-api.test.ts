/**
 * Page slugs and their redirects (spec 04 PGS-364 to PGS-366): a page takes an address from its
 * title, a second save retires the first, and the retired address still resolves to the page.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'slugapi-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  slug: typeof import('@/server/handlers/pages/[id]/slug/route')
  resolve: typeof import('@/server/handlers/pages/slugs/route')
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
    workspaces: await import('@/server/handlers/workspaces/route'),
    slug: await import('@/server/handlers/pages/[id]/slug/route'),
    resolve: await import('@/server/handlers/pages/slugs/route'),
  }
})

async function setup(name: string, title = 'Meeting Notes') {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'One' }))
  ).json()
  return { scope, page }
}

it('takes an address from the title when none is given', async () => {
  const { scope, page } = await setup('Slug from title')
  const body = await (
    await H.slug.PUT(req(`pages/${page.id}/slug?${scope}`, 'PUT', { slug: null }), ctx(page.id))
  ).json()
  expect(body.slug).toBe('meeting-notes')
  expect(body.retired).toBeNull()
})

it('retires the old address and keeps it as a redirect', async () => {
  const { scope, page } = await setup('Slug rename')
  await H.slug.PUT(
    req(`pages/${page.id}/slug?${scope}`, 'PUT', { slug: 'first-address' }),
    ctx(page.id),
  )
  const body = await (
    await H.slug.PUT(
      req(`pages/${page.id}/slug?${scope}`, 'PUT', { slug: 'second-address' }),
      ctx(page.id),
    )
  ).json()
  expect(body.slug).toBe('second-address')
  expect(body.retired).toBe('first-address')
  const old = await (await H.resolve.GET(req(`pages/slugs?${scope}&slug=first-address`))).json()
  expect(old).toEqual({ pageId: page.id, redirect: true })
  const live = await (await H.resolve.GET(req(`pages/slugs?${scope}&slug=second-address`))).json()
  expect(live).toEqual({ pageId: page.id, redirect: false })
})

it('never hands out an address another page already has', async () => {
  const { scope, page } = await setup('Slug clash')
  const other = (
    await (
      await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Other', markdown: 'x' }))
    ).json()
  ).page
  await H.slug.PUT(req(`pages/${page.id}/slug?${scope}`, 'PUT', { slug: 'shared' }), ctx(page.id))
  const body = await (
    await H.slug.PUT(
      req(`pages/${other.id}/slug?${scope}`, 'PUT', { slug: 'shared' }),
      ctx(other.id),
    )
  ).json()
  expect(body.slug).toBe('shared-2')
})

it('lists the live address and the redirects of one page', async () => {
  const { scope, page } = await setup('Slug list')
  await H.slug.PUT(req(`pages/${page.id}/slug?${scope}`, 'PUT', { slug: 'one' }), ctx(page.id))
  await H.slug.PUT(req(`pages/${page.id}/slug?${scope}`, 'PUT', { slug: 'two' }), ctx(page.id))
  const body = await (await H.slug.GET(req(`pages/${page.id}/slug?${scope}`), ctx(page.id))).json()
  expect(body.slugs.map((s: { slug: string }) => s.slug)).toEqual(['one', 'two'])
  expect(body.slugs[0].retiredAt).not.toBeNull()
  expect(body.slugs[1].retiredAt).toBeNull()
})

it('answers null for an address nobody has', async () => {
  const { scope } = await setup('Slug missing')
  const body = await (await H.resolve.GET(req(`pages/slugs?${scope}&slug=nobody`))).json()
  expect(body).toEqual({ pageId: null, redirect: false })
})
