/**
 * The visitor's site search over the files attached to published pages (NAV-002, COL-120).
 *
 * A handout attached to a page used to be invisible on the one surface a reader is most likely to
 * look for it. These tests drive the public route end to end: the file is found by a word inside
 * it, the answer says which page and which block to open, the kind filter narrows honestly, and a
 * file does not make a small site big enough to ship a search box.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { embedMarkdown } from '@learning-hub/core/vault/embeds'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-site-file-search-')), 'search.db')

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
  search: typeof import('@/server/handlers/s/[publicId]/search/route')
}

const FILE_WORD = 'mitochondrion'

let store: Store
let H: Handlers

/**
 * Publishing more pages than the free plan's five is not what this suite is about: the hosted
 * `published_pages` limit blocks the sixth publish (USE-001 rule 8), so the workspace gets the paid
 * set. The limit itself is proved against the route in plan-*.test.ts.
 */
function paidPlan(workspaceId: string): void {
  store.saveEntitlementInputs({
    workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: null,
    source: 'local-default',
  })
}
let publicId = ''
let smallPublicId = ''
let fileBlockId = ''

/** A site over a workspace's pages, published, with its index rebuilt by the publish. */
async function publishSite(input: {
  workspaceId: string
  rootPageId: string
  pageIds: string[]
  title: string
}): Promise<string> {
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({
        workspaceId: input.workspaceId,
        rootPageId: input.rootPageId,
        title: input.title,
      }),
    }),
  )
  const siteId = ((await created.json()) as { site: { id: string } }).site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({
        pages: input.pageIds.map((pageId, position) => ({
          pageId,
          position,
          includeChildren: false,
        })),
      }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  return ((await published.json()) as { site: { publicId: string } }).site.publicId
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    search: await import('@/server/handlers/s/[publicId]/search/route'),
  }
  const workspace = store.createPageWorkspace('Site file search')
  paidPlan(workspace.id)
  const file = store.storeWorkspaceFile(workspace.id, {
    name: 'week-3-handout.txt',
    bytes: new TextEncoder().encode(`Week three handout.\n\nThe ${FILE_WORD} is the powerhouse.`),
  })
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Week three',
    markdown: `Reading notes for week three.\n\n${embedMarkdown(file.id, 'handout')}`,
  })
  // The page write path indexes the file it embeds; the publish copies that row into the site.
  store.reindexPage({ pageId: root.id, workspaceId: workspace.id, nowMs: Date.now() })
  const attachmentRow = store
    .readPageIndex({ pageId: root.id })
    .find((row) => row.kind === 'attachment')
  if (!attachmentRow) throw new Error('the page did not index the file it embeds')
  fileBlockId = attachmentRow.blockId

  const pageIds = [root.id]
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
  publicId = await publishSite({
    workspaceId: workspace.id,
    rootPageId: root.id,
    pageIds,
    title: 'Week three docs',
  })

  // A second site, too small to offer search, whose one page carries the same kind of file.
  const small = store.createPageWorkspace('Small site')
  paidPlan(small.id)
  const smallFile = store.storeWorkspaceFile(small.id, {
    name: 'note.txt',
    bytes: new TextEncoder().encode(`A short note about the ${FILE_WORD}.`),
  })
  const smallRoot = store.createStoredPage({
    workspaceId: small.id,
    title: 'Only page',
    markdown: `One page.\n\n${embedMarkdown(smallFile.id, 'note')}`,
  })
  store.reindexPage({ pageId: smallRoot.id, workspaceId: small.id, nowMs: Date.now() })
  smallPublicId = await publishSite({
    workspaceId: small.id,
    rootPageId: smallRoot.id,
    pageIds: [smallRoot.id],
    title: 'Small docs',
  })
})

const search = (query: string, extra = '') =>
  H.search.GET(new Request(url(`/api/s/${publicId}/search?q=${encodeURIComponent(query)}${extra}`)))

describe('a file attached to a published page', () => {
  it('is found by a word inside it, and says which page and block to open', async () => {
    const res = await search(FILE_WORD)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      results: {
        kind: string
        pageSlug: string
        anchor: string
        attachmentName: string
        snippet: { text: string }
      }[]
      counts: { page: number; attachment: number; total: number }
      pageCount: number
      truncated: boolean
    }
    expect(body.results).toHaveLength(1)
    expect(body.results[0]).toMatchObject({
      kind: 'attachment',
      anchor: fileBlockId,
      attachmentName: 'week-3-handout.txt',
    })
    expect(body.results[0]?.pageSlug).toMatch(/^week-three-/)
    expect(body.results[0]?.snippet.text).toContain(FILE_WORD)
    expect(body.counts).toEqual({ page: 0, attachment: 1, total: 1 })
    expect(body.truncated).toBe(false)
    // The file rides in the index but does not count as a page.
    expect(body.pageCount).toBe(8)
  })

  it('is left out when the reader asks for pages only, and is all there is for files only', async () => {
    const pagesOnly = (await (await search(FILE_WORD, '&kind=page')).json()) as {
      results: unknown[]
    }
    expect(pagesOnly.results).toEqual([])

    const filesOnly = (await (await search(FILE_WORD, '&kind=attachment')).json()) as {
      results: { kind: string }[]
    }
    expect(filesOnly.results.map((hit) => hit.kind)).toEqual(['attachment'])
  })

  it('refuses a kind it does not have instead of answering a wider question', async () => {
    const res = await search(FILE_WORD, '&kind=spreadsheet')
    expect(res.status).toBe(400)
  })

  it('does not make a two-page site big enough to ship a search box', async () => {
    const res = await H.search.GET(
      new Request(url(`/api/s/${smallPublicId}/search?q=${encodeURIComponent(FILE_WORD)}`)),
    )
    expect(res.status).toBe(404)
  })
})
