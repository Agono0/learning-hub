/**
 * Site search route (spec 14.11 NAV-002), driven against a temp SQLite database.
 *
 * The rules under test are the ones a reader feels: a published page is found, an unpublished page
 * is not, a query too short is refused with a message, and a site too small for search does not
 * answer at all.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  SEARCH_MIN_QUERY_LENGTH,
  SEARCH_OFFER_PAGE_COUNT,
  SEARCH_SCOPE_LABEL,
} from '@learning-hub/core/sites'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sites-search-')), 'search.db')

const url = (p: string) => `http://localhost${p}`
const owner = (p: string, init: RequestInit = {}) =>
  new Request(url(p), {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Store = typeof import('@learning-hub/db')
type Handlers = {
  sites: typeof import('@/server/handlers/sites/route')
  pages: typeof import('@/server/handlers/sites/[id]/pages/route')
  publish: typeof import('@/server/handlers/sites/[id]/publish/route')
  search: typeof import('@/server/handlers/sites/[id]/search/route')
}

let store: Store
let H: Handlers
let workspaceId = ''
let siteId = ''
let smallSiteId = ''
const pageIds: string[] = []
let arabicPageId = ''

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    search: await import('@/server/handlers/sites/[id]/search/route'),
  }
  const workspace = store.createPageWorkspace('Search')
  workspaceId = workspace.id
  const root = store.createStoredPage({
    workspaceId,
    title: 'Handbook',
    markdown: 'Welcome to the handbook.',
  })
  pageIds.push(root.id)
  const arabic = store.createStoredPage({
    workspaceId,
    title: 'مُقَدِّمَة',
    markdown: 'هٰذَا نَصٌّ عَرَبِيٌّ مُشَكَّلٌ يَشْرَحُ المَوْضُوع.',
    parentId: root.id,
  })
  arabicPageId = arabic.id
  pageIds.push(arabic.id)
  for (let i = 0; i < SEARCH_OFFER_PAGE_COUNT; i++) {
    const page = store.createStoredPage({
      workspaceId,
      title: `Guide ${i}`,
      markdown: `Install the setup on machine ${i}.`,
      parentId: root.id,
    })
    pageIds.push(page.id)
  }
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId, rootPageId: root.id, title: 'Docs' }),
    }),
  )
  siteId = ((await created.json()) as { site: { id: string } }).site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: pageIds.slice(1).map((pageId) => ({ pageId, includeChildren: false })) }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  expect(published.status).toBe(200)

  const smallRoot = store.createStoredPage({ workspaceId, title: 'One pager', markdown: 'Alone.' })
  const small = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId, rootPageId: smallRoot.id, title: 'Small' }),
    }),
  )
  smallSiteId = ((await small.json()) as { site: { id: string } }).site.id
  await H.publish.POST(owner(`/api/sites/${smallSiteId}/publish`, { method: 'POST' }))
})

const search = (site: string, q: string) =>
  H.search.GET(owner(`/api/sites/${site}/search?q=${encodeURIComponent(q)}`))

describe('site search route', () => {
  it('finds a published page and states the scope', async () => {
    const res = await search(siteId, 'install')
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      search: { results: { pageId: string }[]; scope: string; offerNavigation: boolean }
    }
    expect(body.search.scope).toBe(SEARCH_SCOPE_LABEL)
    expect(body.search.results.length).toBeGreaterThan(0)
    expect(body.search.offerNavigation).toBe(false)
  })

  it('finds a vowelled Arabic page from a query without diacritics', async () => {
    const res = await search(siteId, 'مقدمة')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { search: { results: { pageId: string }[] } }
    expect(body.search.results.map((r) => r.pageId)).toContain(arabicPageId)
  })

  it('refuses a query shorter than the stated length', async () => {
    const res = await search(siteId, 'a'.repeat(SEARCH_MIN_QUERY_LENGTH - 1))
    expect(res.status).toBe(422)
    const body = (await res.json()) as { error: string; detail?: { code?: string } }
    expect(body.error).toContain(String(SEARCH_MIN_QUERY_LENGTH))
    expect(body.detail?.code).toBe('invalid')
  })

  it('answers not-found for a site too small to offer search', async () => {
    const res = await search(smallSiteId, 'alone')
    expect(res.status).toBe(404)
  })

  it('drops an unpublished page from results as soon as it leaves the include list', async () => {
    const before = await search(siteId, 'arabic')
    expect(before.status).toBe(200)
    const kept = pageIds.slice(1).filter((pageId) => pageId !== arabicPageId)
    await H.pages.POST(
      owner(`/api/sites/${siteId}/pages`, {
        method: 'POST',
        ...json({ pages: kept.map((pageId) => ({ pageId, includeChildren: false })) }),
      }),
    )
    const after = await search(siteId, 'مقدمة')
    const body = (await after.json()) as { search: { results: { pageId: string }[] } }
    expect(body.search.results.map((r) => r.pageId)).not.toContain(arabicPageId)
  })
})
