/**
 * The plain site search under load: a site past the page cap gets results from the first pages and a
 * line saying so, and a visitor past the per-minute count gets a 429. Driven against a temp SQLite
 * database through the route handler.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { PUBLIC_LIMITS, resetPublicLimits } from '@/server/public-limits'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sites-search-cap-')), 'cap.db')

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

// The per-address limits only exist when the install trusts a proxy: without `LH_TRUSTED_PROXIES`
// every caller shares the single `direct` bucket (`src/server/public-limits.ts`), so the second
// visitor in the last test is refused by the first visitor's count. This file sends
// `x-forwarded-for` and asserts per-address behaviour, so it has to say a proxy is in front.
process.env.LH_TRUSTED_PROXIES = '*'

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
  // This file publishes a site of 205 pages, and the free plan allows five published pages
  // (`packages/core/src/plans/limits.ts`: `published_pages` is 5 on free and unlimited on paid).
  // Without this the publish is refused 403 `plan.limit.exceeded` and the whole file fails in
  // `beforeAll`, so the two tests in it never run (#5370).
  store.saveEntitlementInputs({
    workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  const rootId = store.createStoredPage({
    workspaceId,
    title: 'Handbook',
    markdown: '# Welcome\n\nRead **this** first.',
  }).id
  const childIds = Array.from(
    { length: 204 },
    (_, i) =>
      store.createStoredPage({
        workspaceId,
        title: `Topic ${i}`,
        markdown: i === 0 ? 'The zebrafish note.' : `Plain text number ${i}.`,
        parentId: rootId,
      }).id,
  )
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
      ...json({ pages: childIds.map((pageId) => ({ pageId, includeChildren: false })) }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  publicId = ((await published.json()) as { site: { publicId: string } }).site.publicId
})

const search = (q: string, xff = '203.0.113.9', id = publicId) =>
  new Request(url(`/api/s/${id}/plain/search?q=${encodeURIComponent(q)}`), {
    headers: { 'x-forwarded-for': xff },
  })

describe('plain site search under load', () => {
  it('searches the first 200 pages of a bigger site and says so', async () => {
    resetPublicLimits()
    const res = await H.search.GET(search('zebrafish'), {
      params: Promise.resolve({ publicId }),
    } as never)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Only the first 200 pages were searched.')
    expect(html).toContain('Topic 0')
  })

  it('refuses a visitor past the per-minute count and still serves another', async () => {
    resetPublicLimits()
    // An unknown site id: the count is taken before any page is read, so this stays cheap.
    const ctx = { params: Promise.resolve({ publicId: 'nope' }) } as never
    for (let i = 0; i < PUBLIC_LIMITS.searchesPerAddressPerMinute; i += 1) {
      expect((await H.search.GET(search('zebrafish', '198.51.100.1', 'nope'), ctx)).status).toBe(
        404,
      )
    }
    const refused = await H.search.GET(search('zebrafish', '198.51.100.1', 'nope'), ctx)
    expect(refused.status).toBe(429)
    expect(refused.headers.get('retry-after')).toBe('60')
    expect((await H.search.GET(search('zebrafish', '198.51.100.2', 'nope'), ctx)).status).toBe(404)
  })
})
