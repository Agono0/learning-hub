/**
 * Site navigation, search, redirects, not-found and robots routes (spec 14.11 NAV-001 to NAV-005),
 * driven against a temp SQLite database.
 *
 * Every owner route is exercised with the real owner session and refused without one; the public
 * routes answer without any credential, because the address is the capability.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-site-nav-api-')), 'nav.db')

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
  site: typeof import('@/server/handlers/sites/[id]/route')
  pages: typeof import('@/server/handlers/sites/[id]/pages/route')
  publish: typeof import('@/server/handlers/sites/[id]/publish/route')
  nav: typeof import('@/server/handlers/sites/[id]/nav/route')
  search: typeof import('@/server/handlers/sites/[id]/search/route')
  redirects: typeof import('@/server/handlers/sites/[id]/redirects/route')
  notFound: typeof import('@/server/handlers/sites/[id]/not-found/route')
  robots: typeof import('@/server/handlers/s/[publicId]/robots.txt/route')
  publicSite: typeof import('@/server/handlers/s/[publicId]/route')
}

let store: Store
let H: Handlers
let workspaceId = ''
let rootId = ''
let childId = ''
let siteId = ''
let publicId = ''

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    site: await import('@/server/handlers/sites/[id]/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    nav: await import('@/server/handlers/sites/[id]/nav/route'),
    search: await import('@/server/handlers/sites/[id]/search/route'),
    redirects: await import('@/server/handlers/sites/[id]/redirects/route'),
    notFound: await import('@/server/handlers/sites/[id]/not-found/route'),
    robots: await import('@/server/handlers/s/[publicId]/robots.txt/route'),
    publicSite: await import('@/server/handlers/s/[publicId]/route'),
  }
  const workspace = store.createPageWorkspace('Site nav')
  workspaceId = workspace.id
  rootId = store.createStoredPage({ workspaceId, title: 'Handbook', markdown: 'Welcome in.' }).id
  childId = store.createStoredPage({
    workspaceId,
    title: 'Setup',
    markdown: 'Install it step by step.',
    parentId: rootId,
  }).id
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId, rootPageId: rootId, title: 'Nav docs' }),
    }),
  )
  siteId = ((await created.json()) as { site: { id: string } }).site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({
        pages: [
          { pageId: rootId, position: 0, includeChildren: false },
          { pageId: childId, position: 1, includeChildren: false },
        ],
      }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  publicId = ((await published.json()) as { site: { publicId: string } }).site.publicId
})

describe('navigation routes (NAV-001)', () => {
  it('refuses every owner route without a credential', async () => {
    for (const res of [
      await H.nav.GET(new Request(url(`/api/sites/${siteId}/nav`))),
      await H.search.GET(new Request(url(`/api/sites/${siteId}/search?q=in`))),
      await H.redirects.GET(new Request(url(`/api/sites/${siteId}/redirects`))),
      await H.notFound.GET(new Request(url(`/api/sites/${siteId}/not-found`))),
    ]) {
      expect(res.status).toBe(401)
    }
  })

  it('stores the owner order and renders the menu for the public', async () => {
    const saved = await H.nav.PATCH(
      owner(`/api/sites/${siteId}/nav`, {
        method: 'PATCH',
        ...json({
          language: 'en',
          items: [
            { id: 'n2', kind: 'page', target: childId, label: '', position: 2 },
            { id: 'n1', kind: 'page', target: rootId, label: 'Start here', position: 1 },
          ],
        }),
      }),
    )
    expect(saved.status).toBe(200)
    const read = await H.nav.GET(owner(`/api/sites/${siteId}/nav?language=en`))
    const body = (await read.json()) as {
      menu: { id: string; label: string; href: string }[]
      hidden: unknown[]
    }
    expect(body.menu.map((m) => m.id)).toEqual(['n1', 'n2'])
    expect(body.menu[0]?.label).toBe('Start here')
    expect(body.hidden).toEqual([])
  })

  it('refuses a third level with a stable code and keeps the stored menu', async () => {
    const res = await H.nav.PATCH(
      owner(`/api/sites/${siteId}/nav`, {
        method: 'PATCH',
        ...json({
          language: 'en',
          items: [
            { id: 'a', kind: 'group', target: null, label: 'A', position: 0 },
            { id: 'b', kind: 'group', target: null, label: 'B', parentId: 'a', position: 0 },
            { id: 'c', kind: 'page', target: rootId, parentId: 'b', position: 0 },
          ],
        }),
      }),
    )
    expect(res.status).toBe(409)
    const read = await H.nav.GET(owner(`/api/sites/${siteId}/nav?language=en`))
    expect(((await read.json()) as { menu: unknown[] }).menu).toHaveLength(2)
  })
})

describe('search routes (NAV-002)', () => {
  it('refuses a short query and finds a word the index holds', async () => {
    store.siteNavRepo.rebuildSearchIndex(siteId, Date.now())
    const short = await H.search.GET(owner(`/api/sites/${siteId}/search?q=a`))
    expect(short.status).toBe(400)
    const hit = await H.search.GET(owner(`/api/sites/${siteId}/search?q=step`))
    const body = (await hit.json()) as {
      scope: string
      results: { slug: string; snippet: { highlights: unknown[] } }[]
    }
    expect(body.scope).toBe('site')
    expect(body.results).toHaveLength(1)
    expect(body.results[0]?.snippet.highlights).toHaveLength(1)
  })
})

describe('redirect routes (NAV-003)', () => {
  it('adds, lists and deletes a redirect, and refuses a loop', async () => {
    const added = await H.redirects.POST(
      owner(`/api/sites/${siteId}/redirects`, {
        method: 'POST',
        ...json({ fromPath: 'old-setup', toPath: 'setup' }),
      }),
    )
    expect(added.status).toBe(200)
    const listed = await H.redirects.GET(owner(`/api/sites/${siteId}/redirects`))
    const body = (await listed.json()) as { redirects: { fromPath: string; toPath: string }[] }
    expect(body.redirects).toHaveLength(1)

    const loop = await H.redirects.POST(
      owner(`/api/sites/${siteId}/redirects`, {
        method: 'POST',
        ...json({ fromPath: 'setup', toPath: 'old-setup' }),
      }),
    )
    expect(loop.status).toBe(409)

    const removed = await H.redirects.DELETE(
      owner(`/api/sites/${siteId}/redirects?from=old-setup`, { method: 'DELETE' }),
    )
    expect(removed.status).toBe(200)
    expect(
      (
        (await (await H.redirects.GET(owner(`/api/sites/${siteId}/redirects`))).json()) as {
          redirects: unknown[]
        }
      ).redirects,
    ).toHaveLength(0)
  })
})

describe('public routes (NAV-003, NAV-004, NAV-005)', () => {
  it('answers an old path with a 301 and no body', async () => {
    await H.redirects.POST(
      owner(`/api/sites/${siteId}/redirects`, {
        method: 'POST',
        ...json({ fromPath: 'gone', toPath: 'handbook' }),
      }),
    )
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}?path=gone`)))
    expect(res.status).toBe(301)
    expect(res.headers.get('location')).toBe(`/s/${publicId}/handbook`)
    expect(await res.text()).toBe('')
  })

  it('answers a missing path with the site not-found text, the menu and a real 404', async () => {
    await H.notFound.PATCH(
      owner(`/api/sites/${siteId}/not-found`, {
        method: 'PATCH',
        ...json({ body: 'Nothing here. Try the menu.' }),
      }),
    )
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}?path=nowhere`)))
    expect(res.status).toBe(404)
    const body = (await res.json()) as {
      notFound: { text: string; menu: { href: string }[] }
    }
    expect(body.notFound.text).toBe('Nothing here. Try the menu.')
    expect(body.notFound.menu.length).toBeGreaterThan(0)
  })

  it('serves robots.txt with the sitemap address and keeps private paths out', async () => {
    // SIT-006 rule 1: indexing is off until the owner turns it on, so the rule disallows first.
    const off = await H.robots.GET(new Request(url(`/api/s/${publicId}/robots.txt`)))
    expect(off.status).toBe(200)
    expect(await off.text()).toBe('User-agent: *\nDisallow: /\n')

    await H.site.PATCH(
      owner(`/api/sites/${siteId}`, { method: 'PATCH', ...json({ indexable: true }) }),
    )
    const res = await H.robots.GET(new Request(url(`/api/s/${publicId}/robots.txt`)))
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(text).toContain(`Sitemap: http://localhost/s/${publicId}/sitemap.xml`)
    expect(text).toContain(`Disallow: /s/${publicId}/search`)
  })

  it('answers robots.txt not-found for a site that does not exist', async () => {
    const res = await H.robots.GET(new Request(url('/api/s/nosuchsite/robots.txt')))
    expect(res.status).toBe(404)
  })
})
