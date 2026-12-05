/**
 * A published site with JavaScript off (NJS-002, spec 14.122), driven against a temp SQLite
 * database: the plain page renders server-side with its menu and search box, the search GET
 * lands on a results page, and a site that is gone answers the same not-found body as a page
 * that is not in it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { copy } from './support/copy'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sites-njs-')), 'njs.db')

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
  plain: typeof import('@/server/handlers/s/[publicId]/plain/route')
  search: typeof import('@/server/handlers/s/[publicId]/plain/search/route')
}

let store: Store
let H: Handlers
let publicId = ''

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    plain: await import('@/server/handlers/s/[publicId]/plain/route'),
    search: await import('@/server/handlers/s/[publicId]/plain/search/route'),
  }
  const workspaceId = store.createPageWorkspace('No-script').id
  const rootId = store.createStoredPage({
    workspaceId,
    title: 'Handbook',
    markdown: '# Welcome\n\nRead **this** first.',
  }).id
  const childId = store.createStoredPage({
    workspaceId,
    title: 'Setup',
    markdown: 'Install the app and sign in.',
    parentId: rootId,
  }).id
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId, rootPageId: rootId, title: 'Docs' }),
    }),
  )
  const siteId = ((await created.json()) as { site: { id: string } }).site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: [{ pageId: childId, includeChildren: false }] }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  publicId = ((await published.json()) as { site: { publicId: string } }).site.publicId
})

describe('the plain page', () => {
  it('serves a complete HTML document with the menu and the search box', async () => {
    const res = await H.plain.GET(new Request(url(`/api/s/${publicId}/plain`)))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    // No script source at all: the page is told it needs none.
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'")
    const html = await res.text()
    expect(html).toContain('<!doctype html>')
    expect(html).not.toContain('<script>')
    expect(html).toContain('<h1>Welcome</h1>')
    expect(html).toContain('<strong>this</strong>')
    // The menu links to the other page through the plain route.
    expect(html).toContain(`/api/s/${publicId}/plain?path=`)
    expect(html).toContain('Setup')
    // The search box is a real GET form landing on the results page.
    expect(html).toContain('method="get"')
    expect(html).toContain(`action="/api/s/${publicId}/plain/search"`)
  })

  it('answers a page that is not in the site with the plain not-found body', async () => {
    const res = await H.plain.GET(new Request(url(`/api/s/${publicId}/plain?path=nope`)))
    expect(res.status).toBe(404)
    const html = await res.text()
    expect(html).toContain('This site is not available.')
  })
})

describe('the plain search', () => {
  it('answers a GET with the matching page and the scope statement', async () => {
    const res = await H.search.GET(new Request(url(`/api/s/${publicId}/plain/search?q=install`)))
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Results for install')
    expect(html).toContain('Results from this site only.')
    expect(html).toContain('Setup')
  })

  it('offers the navigation when nothing matches', async () => {
    const res = await H.search.GET(new Request(url(`/api/s/${publicId}/plain/search?q=zzz`)))
    const html = await res.text()
    expect(html).toContain('Nothing matched.')
    expect(html).toContain('Handbook')
  })

  it('refuses a one-letter query with a message', async () => {
    const res = await H.search.GET(new Request(url(`/api/s/${publicId}/plain/search?q=a`)))
    const html = await res.text()
    expect(html).toContain(copy('l7.noscript.site.search.short', { min: 2 }))
  })
})
