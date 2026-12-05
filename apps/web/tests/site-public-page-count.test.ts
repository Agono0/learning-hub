/**
 * The page route answers "is this site big enough to search" with a count, not by reading the site
 * (#2391), and it is counted against the public read limit like the other public read.
 *
 * `search.enabled` is rule 9's question: a page count. It used to be answered by loading every
 * document in the index, bodies included, on every anonymous page view.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-site-count-')), 'count.db')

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

let store: Store
let H: {
  sites: typeof import('@/server/handlers/sites/route')
  pages: typeof import('@/server/handlers/sites/[id]/pages/route')
  publish: typeof import('@/server/handlers/sites/[id]/publish/route')
  publicPage: typeof import('@/server/handlers/s/[publicId]/route')
}
let siteId = ''
let publicId = ''
let pageCount = 0

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    publicPage: await import('@/server/handlers/s/[publicId]/route'),
  }
  const workspace = store.createPageWorkspace('Site page count')
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Install guide',
    markdown: 'Run the installer, then open the app.',
  })
  const ids = [root.id]
  for (let i = 1; i < 8; i += 1) {
    const page = store.createStoredPage({
      workspaceId: workspace.id,
      title: `Chapter ${i}`,
      markdown: `Body of chapter ${i}.`,
      parentId: root.id,
    })
    ids.push(page.id)
  }
  pageCount = ids.length
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId: workspace.id, rootPageId: ids[0], title: 'Counted site' }),
    }),
  )
  siteId = ((await created.json()) as { site: { id: string } }).site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({
        pages: ids.map((pageId, position) => ({ pageId, position, includeChildren: false })),
      }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  publicId = ((await published.json()) as { site: { publicId: string } }).site.publicId
  store.siteNavRepo.rebuildSearchIndex(siteId, Date.now())
})

const page = () => H.publicPage.GET(new Request(url(`/api/s/${publicId}`)))

describe('the count behind the search box', () => {
  it('agrees with the documents the search itself reads', () => {
    expect(store.siteNavRepo.listSearchDocs(siteId).length).toBe(pageCount)
    expect(store.siteNavRepo.countSearchPageDocs(siteId)).toBe(pageCount)
  })

  it('leaves an attachment out of the count, the way the array count does', () => {
    store
      .getDb()
      .insert(store.siteSearchDocs)
      .values({
        siteId,
        slug: 'install-guide#b1',
        title: 'handout.pdf',
        body: 'handout.pdf\nthe handout text',
        accessRule: null,
        updatedAt: Date.now(),
      })
      .run()
    expect(store.siteNavRepo.listSearchDocs(siteId).length).toBe(pageCount + 1)
    expect(store.siteNavRepo.countSearchPageDocs(siteId)).toBe(pageCount)
  })

  it('still offers search to the visitor, from that count', async () => {
    const res = await page()
    expect(res.status).toBe(200)
    const body = (await res.json()) as { search: { enabled: boolean } }
    expect(body.search.enabled).toBe(true)
  })
})

describe('the route', () => {
  it('asks for a count and never reads the documents', () => {
    const src = readFileSync(
      new URL('../src/server/handlers/s/[publicId]/route.ts', import.meta.url),
      'utf8',
    )
    expect(src).toContain('countSearchPageDocs(')
    expect(src).not.toContain('listSearchDocs(')
    expect(src).toContain('allowRead(')
  })

  it('turns a visitor away after the stated reads, with a body that says nothing about the site', async () => {
    let last: Response | null = null
    for (let i = 0; i < 130; i += 1) last = await page()
    expect(last!.status).toBe(429)
    expect(await last!.json()).toEqual({ error: 'too_many_requests' })
  })
})
