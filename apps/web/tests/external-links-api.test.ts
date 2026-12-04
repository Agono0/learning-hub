/**
 * /api/pages/[id]/external-links (spec 05 KNW-510, KNW-511): the page's addresses with the core's
 * decisions, private addresses refused without a fetch, a check recorded once due, and a fresh
 * check never re-run inside the 14 day window.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'extlinks-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  external: typeof import('@/server/handlers/pages/[id]/external-links/route')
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

let workspaceId = ''
let pageId = ''
const fetches: string[] = []

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    external: await import('@/server/handlers/pages/[id]/external-links/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'External links' }))
  ).json()
  workspaceId = workspace.id
  const res = await H.pages.POST(
    req(`pages?workspaceId=${workspaceId}`, 'POST', {
      title: 'Links',
      markdown:
        'Read [the docs](https://docs.example.com/guide) and also http://192.168.1.1/inside and https://docs.example.com/guide again.',
    }),
  )
  pageId = (await res.json()).page.id
})

afterEach(() => {
  H.external.setExternalLinkFetchForTests(null)
})

it('lists the page’s addresses with decisions, de-duplicated, refusing the private one', async () => {
  const body = await (
    await H.external.GET(
      req(`pages/${pageId}/external-links?workspaceId=${workspaceId}`),
      ctx(pageId),
    )
  ).json()
  const urls = body.links.map((l: { url: string }) => l.url)
  expect(urls).toContain('https://docs.example.com/guide')
  expect(urls.filter((u: string) => u === 'https://docs.example.com/guide')).toHaveLength(1)
  const priv = body.links.find((l: { url: string }) => l.url === 'http://192.168.1.1/inside')
  expect(priv.allowed).toBe(false)
  expect(priv.refusal).toBe('private')
  const docs = body.links.find((l: { url: string }) => l.url === 'https://docs.example.com/guide')
  expect(docs.allowed).toBe(true)
  expect(docs.due).toBe(true)
  expect(docs.state).toBeNull()
})

it('refuses the private address without any fetch and checks the due one', async () => {
  fetches.length = 0
  H.external.setExternalLinkFetchForTests(async (url, init) => {
    fetches.push(`${init.method} ${url}`)
    return { status: init.method === 'HEAD' ? 405 : 200, url }
  })
  const body = await (
    await H.external.POST(
      req(`pages/${pageId}/external-links?workspaceId=${workspaceId}`, 'POST', {}),
      ctx(pageId),
    )
  ).json()
  const refused = body.results.find((r: { url: string }) => r.url.includes('192.168.1.1'))
  expect(refused.outcome).toBe('refused')
  expect(refused.reason).toBe('private')
  expect(fetches.some((f) => f.includes('192.168.1.1'))).toBe(false)
  // HEAD refused (405), so the core's rule 3 fell back to one capped GET.
  expect(fetches).toEqual([
    'HEAD https://docs.example.com/guide',
    'GET https://docs.example.com/guide',
  ])
  const checked = body.results.find((r: { url: string }) => r.url.includes('docs.example.com'))
  expect(checked.outcome).toBe('checked')
  expect(checked.state).toBe('ok')
})

it('never re-checks inside the 14 day window and badges only the badge states', async () => {
  const body = await (
    await H.external.POST(
      req(`pages/${pageId}/external-links?workspaceId=${workspaceId}`, 'POST', {}),
      ctx(pageId),
    )
  ).json()
  const skipped = body.results.find((r: { url: string }) => r.url.includes('docs.example.com'))
  expect(skipped.outcome).toBe('skipped')
  const list = await (
    await H.external.GET(
      req(`pages/${pageId}/external-links?workspaceId=${workspaceId}`),
      ctx(pageId),
    )
  ).json()
  const docs = list.links.find((l: { url: string }) => l.url.includes('docs.example.com'))
  expect(docs.state).toBe('ok')
  expect(docs.badge).toBe(false)
  expect(docs.stateLabelKey).toBe('external.state.ok')
  expect(docs.due).toBe(false)
})

it('records a cross-host redirect and flags it', async () => {
  H.external.setExternalLinkFetchForTests(async () => ({
    status: 200,
    url: 'https://other-example.org/landing',
  }))
  // Force due-ness by checking a second address that has never been checked.
  const res = await H.pages.POST(
    req(`pages?workspaceId=${workspaceId}`, 'POST', {
      title: 'Redirect page',
      markdown: 'See https://old.example.com/start for the details of the thing we moved away',
    }),
  )
  const id = (await res.json()).page.id
  const body = await (
    await H.external.POST(
      req(`pages/${id}/external-links?workspaceId=${workspaceId}`, 'POST', {}),
      ctx(id),
    )
  ).json()
  expect(body.results[0].state).toBe('redirect')
  const list = await (
    await H.external.GET(req(`pages/${id}/external-links?workspaceId=${workspaceId}`), ctx(id))
  ).json()
  expect(list.links[0].badge).toBe(true)
  expect(list.links[0].crossHostRedirect).toBe(true)
})
