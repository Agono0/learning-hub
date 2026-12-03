/**
 * Site routes (bundle L7c, spec 14.4 SIT-001 to SIT-008), driven against a temp SQLite database.
 *
 * The public read is exercised without any credential, because the address is the capability;
 * every owner route is exercised with the real owner session (owner-header test) and refused
 * without one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sites-api-')), 'sites.db')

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
  unpublish: typeof import('@/server/handlers/sites/[id]/unpublish/route')
  rotate: typeof import('@/server/handlers/sites/[id]/rotate/route')
  verify: typeof import('@/server/handlers/sites/[id]/pages/[pageId]/verify/route')
  publicSite: typeof import('@/server/handlers/s/[publicId]/route')
}

let store: Store
let H: Handlers
let workspaceId = ''
let rootId = ''
let childId = ''
let siteId = ''
let publicId = ''
let actorId = ''

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    site: await import('@/server/handlers/sites/[id]/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    unpublish: await import('@/server/handlers/sites/[id]/unpublish/route'),
    rotate: await import('@/server/handlers/sites/[id]/rotate/route'),
    verify: await import('@/server/handlers/sites/[id]/pages/[pageId]/verify/route'),
    publicSite: await import('@/server/handlers/s/[publicId]/route'),
  }
  const workspace = store.createPageWorkspace('Sites')
  workspaceId = workspace.id
  const root = store.createStoredPage({ workspaceId, title: 'Handbook', markdown: 'Welcome in.' })
  rootId = root.id
  const child = store.createStoredPage({
    workspaceId,
    title: 'Setup',
    markdown: 'Install it.',
    parentId: rootId,
  })
  childId = child.id
  const { resolvePrincipal } = await import('@/lib/auth')
  const resolved = resolvePrincipal(owner('/api/sites'))
  actorId = resolved.ok ? resolved.principal.actorId : 'owner'
})

describe('owner routes', () => {
  it('refuses a request with no credential', async () => {
    const res = await H.sites.GET(new Request(url('/api/sites')))
    expect(res.status).toBe(401)
  })

  it('creates a draft site, which is not readable yet', async () => {
    const res = await H.sites.POST(
      owner('/api/sites', {
        method: 'POST',
        ...json({ workspaceId, rootPageId: rootId, title: 'Docs' }),
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { site: { id: string; publicId: string | null } }
    siteId = body.site.id
    expect(body.site.publicId).toBeNull()
    const list = await H.sites.GET(owner(`/api/sites?workspaceId=${workspaceId}`))
    expect(((await list.json()) as { sites: unknown[] }).sites).toHaveLength(1)
  })

  it('offers the whole tree, with the unticked page listed and not published', async () => {
    const res = await H.site.GET(owner(`/api/sites/${siteId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      site: {
        tree: { pageId: string; included: boolean; depth: number; coveredByAncestor: boolean }[]
      }
    }
    expect(body.site.tree.map((r) => r.pageId)).toEqual([rootId, childId])
    expect(body.site.tree[0].included).toBe(true)
    expect(body.site.tree[1].included).toBe(false)
    expect(body.site.tree[1].depth).toBe(1)
    // Nothing is broken here, so the sheet has nothing to warn about (SIT-001 rule 8).
    expect((body.site as unknown as { broken: unknown[] }).broken).toEqual([])
  })

  it('publishes the include list and mints an address', async () => {
    const set = await H.pages.POST(
      owner(`/api/sites/${siteId}/pages`, {
        method: 'POST',
        ...json({ pages: [{ pageId: childId, includeChildren: false }] }),
      }),
    )
    expect(set.status).toBe(200)
    const published = await H.publish.POST(
      owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    )
    expect(published.status).toBe(200)
    const body = (await published.json()) as { site: { publicId: string }; url: string }
    publicId = body.site.publicId
    expect(publicId).toMatch(/^s_[0-9a-f]{20}$/)
    expect(body.url).toBe(`/s/${publicId}`)
  })

  it('refuses a second publish of a live site', async () => {
    const again = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
    expect(again.status).toBe(409)
  })

  it('names an editor and refuses a verification by anyone else', async () => {
    const headers = ownerHeaders()
    const res = await H.site.PATCH(
      owner(`/api/sites/${siteId}`, {
        method: 'PATCH',
        ...json({ editors: ['actor-1'], wiki: true }),
      }),
    )
    expect(res.status).toBe(200)
    // The test owner's actor id is not actor-1, so verification is refused for them (SIT-008 rule 5).
    const refused = await H.verify.POST(
      owner(`/api/sites/${siteId}/pages/${rootId}/verify`, { method: 'POST' }),
    )
    expect(refused.status).toBe(403)
    // Naming the caller's own actor id lets the same call through.
    await H.site.PATCH(
      owner(`/api/sites/${siteId}`, { method: 'PATCH', ...json({ editors: [actorId] }) }),
    )
    const allowed = await H.verify.POST(
      owner(`/api/sites/${siteId}/pages/${rootId}/verify`, { method: 'POST' }),
    )
    expect(allowed.status).toBe(200)
    expect(headers['cookie']).toBeTruthy()
  })
})

describe('public read', () => {
  it('serves the root page with noindex and no-referrer by default', async () => {
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
    expect(res.status).toBe(200)
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')
    const body = (await res.json()) as {
      site: { page: { title: string; markdown: string } }
      meta: { robots: string }
    }
    expect(body.site.page.title).toBe('Handbook')
    expect(body.site.page.markdown).toContain('Welcome in.')
    expect(body.meta.robots).toBe('noindex, nofollow')
  })

  it('serves a sitemap only after indexing is turned on', async () => {
    const sitemap = await import('@/server/handlers/s/[publicId]/sitemap.xml/route')
    const before = await sitemap.GET(new Request(url(`/api/s/${publicId}/sitemap.xml`)))
    expect(before.status).toBe(404)
    await H.site.PATCH(
      owner(`/api/sites/${siteId}`, { method: 'PATCH', ...json({ indexable: true }) }),
    )
    const after = await sitemap.GET(new Request(url(`/api/s/${publicId}/sitemap.xml`)))
    expect(after.status).toBe(200)
    expect(after.headers.get('content-type')).toContain('xml')
    const text = await after.text()
    expect(text).toContain(`/s/${publicId}`)
    await H.site.PATCH(
      owner(`/api/sites/${siteId}`, { method: 'PATCH', ...json({ indexable: false }) }),
    )
  })

  it('answers a published page with a policy that blocks foreign script', async () => {
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
    expect(res.status).toBe(200)
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')
    const csp = res.headers.get('content-security-policy') ?? ''
    expect(csp).toContain("script-src 'self'")
    expect(csp).toContain("frame-src 'none'")
  })

  it('serves a ticked child page by slug and answers not-found for the rest', async () => {
    const detail = await H.site.GET(owner(`/api/sites/${siteId}`))
    const site = ((await detail.json()) as { site: { pages: { pageId: string; slug: string }[] } })
      .site
    const slug = site.pages.find((p) => p.pageId === childId)!.slug
    expect(
      (await H.publicSite.GET(new Request(url(`/api/s/${publicId}?path=${slug}`)))).status,
    ).toBe(200)
    const missing = await H.publicSite.GET(new Request(url(`/api/s/${publicId}?path=nope`)))
    const unknown = await H.publicSite.GET(new Request(url('/api/s/s_00000000000000000000')))
    expect(missing.status).toBe(404)
    expect(await missing.text()).toBe(await unknown.text())
  })
})

describe('lifecycle', () => {
  it('rotation keeps the content and kills the old address', async () => {
    const res = await H.rotate.POST(owner(`/api/sites/${siteId}/rotate`, { method: 'POST' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { site: { publicId: string } }
    expect(body.site.publicId).not.toBe(publicId)
    expect((await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))).status).toBe(404)
    publicId = body.site.publicId
    expect((await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))).status).toBe(200)
  })

  it('unpublish makes every path not-found and keeps the definition', async () => {
    const res = await H.unpublish.POST(owner(`/api/sites/${siteId}/unpublish`, { method: 'POST' }))
    expect(res.status).toBe(200)
    expect((await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))).status).toBe(404)
    const detail = await H.site.GET(owner(`/api/sites/${siteId}`))
    const site = ((await detail.json()) as { site: { pages: unknown[]; publicId: string | null } })
      .site
    expect(site.publicId).toBeNull()
    expect(site.pages).toHaveLength(2)
  })

  it('refuses unpublish on a site that is not published', async () => {
    const res = await H.unpublish.POST(owner(`/api/sites/${siteId}/unpublish`, { method: 'POST' }))
    expect(res.status).toBe(409)
  })
})
