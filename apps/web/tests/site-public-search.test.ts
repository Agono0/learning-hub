/**
 * The visitor's site search (spec 14.11 NAV-002), driven against a temp SQLite database.
 *
 * Three refusals and one answer: an address that never existed, a site that was unpublished, and
 * a query too short to run are all refused with a body a probe cannot use to tell them apart from
 * a broken index; a real query answers with the site's own published pages and marks the words.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-site-search-')), 'search.db')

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
  unpublish: typeof import('@/server/handlers/sites/[id]/unpublish/route')
  search: typeof import('@/server/handlers/s/[publicId]/search/route')
  publicPage: typeof import('@/server/handlers/s/[publicId]/route')
  plainSearch: typeof import('@/server/handlers/s/[publicId]/plain/search/route')
}

let store: Store
let H: Handlers
let siteId = ''
let publicId = ''
const pageIds: string[] = []

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    unpublish: await import('@/server/handlers/sites/[id]/unpublish/route'),
    search: await import('@/server/handlers/s/[publicId]/search/route'),
    publicPage: await import('@/server/handlers/s/[publicId]/route'),
    plainSearch: await import('@/server/handlers/s/[publicId]/plain/search/route'),
  }
  const workspace = store.createPageWorkspace('Site search')
  // Nine pages go live in this suite, and a publish now counts every page it brings live against
  // the free plan's five, so the workspace is given the paid set once here. The limit itself is
  // proved at the route in plan-sites-limit.test.ts.
  store.saveEntitlementInputs({
    workspaceId: workspace.id,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: null,
    source: 'local-default',
  })
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Install guide',
    markdown: 'Run the installer, then open the app.',
  })
  pageIds.push(root.id)
  // Eight pages is the stated minimum for a site to offer search at all (rule 9).
  for (let i = 1; i < 8; i += 1) {
    const page = store.createStoredPage({
      workspaceId: workspace.id,
      title: `Chapter ${i}`,
      markdown: `Body of chapter ${i}.`,
      parentId: root.id,
    })
    pageIds.push(page.id)
  }
  const arabic = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'مُحَمَّد',
    markdown: 'سيرة مُحَمَّد في المدينة.',
    parentId: root.id,
  })
  pageIds.push(arabic.id)
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId: workspace.id, rootPageId: pageIds[0], title: 'Search docs' }),
    }),
  )
  siteId = ((await created.json()) as { site: { id: string } }).site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({
        pages: pageIds.map((pageId, position) => ({ pageId, position, includeChildren: false })),
      }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  publicId = ((await published.json()) as { site: { publicId: string } }).site.publicId
  store.siteNavRepo.rebuildSearchIndex(siteId, Date.now())
})

const search = (q: string) =>
  H.search.GET(new Request(url(`/api/s/${publicId}/search?q=${encodeURIComponent(q)}`)))

describe('a visitor search that refuses', () => {
  it('answers an address that never existed with the one not-found body', async () => {
    const res = await H.search.GET(
      new Request(url('/api/s/s_00000000000000000000/search?q=install')),
    )
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Not found' })
  })
})

describe('a visitor search that answers', () => {
  it('finds a published page and marks the matched words', async () => {
    const res = await search('installer')
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      scope: string
      query: string
      results: { slug: string; title: string; snippet: { highlights: unknown[] } }[]
    }
    expect(body.scope).toBe('site')
    expect(body.query).toBe('installer')
    expect(body.results.length).toBeGreaterThan(0)
    expect(body.results[0]!.snippet.highlights.length).toBeGreaterThan(0)
  })

  it('finds an Arabic word typed without its diacritics', async () => {
    const res = await search('محمد')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { results: { title: string }[] }
    expect(body.results.map((r) => r.title)).toContain('مُحَمَّد')
  })

  it('refuses an empty query with the stated minimum instead of an empty list', async () => {
    const res = await search('')
    expect(res.status).toBe(400)
    const body = (await res.json()) as { error: string; detail?: { code?: string } }
    expect(body.detail?.code).toBe('query_short')
  })

  it('refuses a one-letter query the same way', async () => {
    const res = await search('i')
    expect(res.status).toBe(400)
  })
})

describe('the search box follows the index it reads (NAV-002 rules 8 and 9)', () => {
  it('drops the box when a page leaves the site without a second publish', async () => {
    const workspace = store.createPageWorkspace('Shrinking site')
    store.saveEntitlementInputs({
      workspaceId: workspace.id,
      planId: 'paid',
      grants: [],
      restrictions: [],
      resolvedAt: null,
      source: 'local-default',
    })
    const rootPage = store.createStoredPage({
      workspaceId: workspace.id,
      title: 'Shrinking root',
      markdown: 'Shrinking root body.',
    })
    const eight = [rootPage.id]
    for (let i = 1; i < 8; i += 1) {
      eight.push(
        store.createStoredPage({
          workspaceId: workspace.id,
          title: `Shrink leaf ${i}`,
          markdown: `Shrink leaf body ${i}.`,
          parentId: rootPage.id,
        }).id,
      )
    }
    const created = await H.sites.POST(
      owner('/api/sites', {
        method: 'POST',
        ...json({ workspaceId: workspace.id, rootPageId: rootPage.id, title: 'Shrinking site' }),
      }),
    )
    const smallId = ((await created.json()) as { site: { id: string } }).site.id
    const tick = (pages: string[]) =>
      H.pages.POST(
        owner(`/api/sites/${smallId}/pages`, {
          method: 'POST',
          ...json({
            pages: pages.map((pageId, position) => ({ pageId, position, includeChildren: false })),
          }),
        }),
      )
    await tick(eight)
    const published = await H.publish.POST(
      owner(`/api/sites/${smallId}/publish`, { method: 'POST' }),
    )
    const smallPublic = ((await published.json()) as { site: { publicId: string } }).site.publicId

    const boxOffered = async () => {
      const res = await H.publicPage.GET(new Request(url(`/api/s/${smallPublic}`)))
      return ((await res.json()) as { search: { enabled: boolean } }).search.enabled
    }

    // Eight published pages: the site is big enough, so the box is offered (rule 9).
    expect(await boxOffered()).toBe(true)

    // One page leaves the site's include list, with no second publish. The index the page route
    // reads is refreshed before the decision, so the box goes with it rather than staying until
    // some later request happens to search.
    await tick(eight.slice(0, 7))

    expect(await boxOffered()).toBe(false)
  })
})

describe('after the owner unpublishes', () => {
  it('answers exactly as it answers an address that never existed', async () => {
    const before = await H.search.GET(
      new Request(url('/api/s/s_00000000000000000000/search?q=install')),
    )
    const beforeBody = await before.text()
    await H.unpublish.POST(owner(`/api/sites/${siteId}/unpublish`, { method: 'POST' }))
    const after = await search('install')
    expect(after.status).toBe(404)
    expect(await after.text()).toBe(beforeBody)
  })
})

describe('a visitor who searches too fast', () => {
  it('is turned away by the JSON search, and by the plain one from the same budget', async () => {
    // Every search walks the whole index, so the budget is per visitor per minute, and the two
    // endpoints share it: same key, same bucket (#2391).
    let last: Response | null = null
    for (let i = 0; i < 25; i += 1) last = await search('installer')
    expect(last!.status).toBe(429)
    expect(last!.headers.get('retry-after')).toBe('60')
    expect(await last!.json()).toEqual({ error: 'too_many_requests' })

    // The plain sibling keeps its own words and its own content type, with the same status and wait.
    const plain = await H.plainSearch.GET(
      new Request(url(`/api/s/${publicId}/plain/search?q=installer`)),
    )
    expect(plain.status).toBe(429)
    expect(plain.headers.get('retry-after')).toBe('60')
    expect(plain.headers.get('content-type')).toContain('text/plain')
    expect(await plain.text()).toContain('Too many searches')
  })
})
