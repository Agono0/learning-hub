/**
 * The published-pages limit covers a published site too (ENT-003; spec 15.2, USE-001 rule 8).
 *
 * A live site is a hosted page that exists, so it costs one of the plan's published pages and the
 * level counts pages and sites together. The refusal happens before the address is minted, so a
 * refused publish leaves the site unpublished rather than half-live.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'plan-sites-')), 'sites.db')

const owner = (p: string, init: RequestInit = {}) =>
  new Request(`http://localhost${p}`, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

let store: typeof import('@learning-hub/db')
let H: {
  sites: typeof import('@/server/handlers/sites/route')
  sitePages: typeof import('@/server/handlers/sites/[id]/pages/route')
  sitePublish: typeof import('@/server/handlers/sites/[id]/publish/route')
  pages: typeof import('@/server/handlers/pages/route')
  linkAccess: typeof import('@/server/handlers/pages/[id]/link-access/route')
  pagePublish: typeof import('@/server/handlers/pages/[id]/publish/route')
  readings: typeof import('@/server/usage-readings')
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    sitePages: await import('@/server/handlers/sites/[id]/pages/route'),
    sitePublish: await import('@/server/handlers/sites/[id]/publish/route'),
    pages: await import('@/server/handlers/pages/route'),
    linkAccess: await import('@/server/handlers/pages/[id]/link-access/route'),
    pagePublish: await import('@/server/handlers/pages/[id]/publish/route'),
    readings: await import('@/server/usage-readings'),
  }
})

async function publishPage(workspaceId: string, title: string): Promise<string> {
  const scope = `workspaceId=${workspaceId}`
  const doc = (
    await (
      await H.pages.POST(
        owner(`/api/pages?${scope}`, {
          method: 'POST',
          ...json({ title, markdown: `# ${title}\n` }),
        }),
      )
    ).json()
  ).page
  await H.linkAccess.POST(
    owner(`/api/pages/${doc.id}/link-access?${scope}`, {
      method: 'POST',
      ...json({ state: 'anyone' }),
    }),
    ctx(doc.id),
  )
  const res = await H.pagePublish.POST(
    owner(`/api/pages/${doc.id}/publish?${scope}`, { method: 'POST', ...json({}) }),
    ctx(doc.id),
  )
  expect(res.status).toBe(200)
  return doc.id as string
}

async function makeSite(workspaceId: string, rootPageId: string): Promise<string> {
  const created = await (
    await H.sites.POST(
      owner('/api/sites', {
        method: 'POST',
        ...json({ workspaceId, rootPageId, title: 'Handbook' }),
      }),
    )
  ).json()
  const siteId: string = created.site.id
  await H.sitePages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: [{ pageId: rootPageId }] }),
    }),
    ctx(siteId),
  )
  return siteId
}

it('counts a published site against the same five pages, and refuses the sixth thing', async () => {
  const workspace = store.createPageWorkspace('Limits sites')
  // Five published pages fill the free plan exactly.
  for (let i = 1; i <= 5; i += 1) await publishPage(workspace.id, `Page ${i}`)

  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Handbook',
    markdown: 'Welcome.',
  })
  const siteId = await makeSite(workspace.id, root.id)

  const refused = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(refused.status).toBe(403)
  const body = (await refused.json()) as {
    code: string
    detail: { limitKey: string; usage: number; limit: number }
  }
  expect(body.code).toBe('plan.limit.exceeded')
  expect(body.detail.limitKey).toBe('published_pages')
  expect(body.detail.usage).toBe(5)
  expect(body.detail.limit).toBe(5)
  // A refusal mints nothing: the site is still unpublished.
  expect(store.sitesRepo.getSite(siteId)?.publicId ?? null).toBeNull()
})

it('publishes a site under the cap and counts it in the meter', async () => {
  const workspace = store.createPageWorkspace('Limits site only')
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Handbook',
    markdown: 'Welcome.',
  })
  const siteId = await makeSite(workspace.id, root.id)

  const published = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(published.status).toBe(200)

  const now = new Date().toISOString()
  const cycle = H.readings.currentCycleByLimit('UTC', now).published_pages
  const meter = store.readMeter({
    workspaceId: workspace.id,
    limitKey: 'published_pages',
    windowStart: cycle,
  })
  expect(meter?.value).toBe(1)
})

/** The level in the spec's unit: a live site costs its live page count, floor one. */
function meterFor(workspaceId: string): number | undefined {
  const now = new Date().toISOString()
  const cycle = H.readings.currentCycleByLimit('UTC', now).published_pages
  return store.readMeter({ workspaceId, limitKey: 'published_pages', windowStart: cycle })?.value
}

it('counts a live site as its live page count', async () => {
  const workspace = store.createPageWorkspace('Limits site pages')
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Root',
    markdown: 'Root.',
  })
  const leaves = [1, 2].map(
    (i) =>
      store.createStoredPage({
        workspaceId: workspace.id,
        parentId: root.id,
        title: `Leaf ${i}`,
        markdown: `Leaf ${i}.`,
      }).id,
  )
  const siteId = await makeSite(workspace.id, root.id)
  const ids = [root.id, ...leaves]
  const set = await H.sitePages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: ids.map((pageId) => ({ pageId })) }),
    }),
    ctx(siteId),
  )
  expect(set.status).toBe(200)

  const published = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(published.status).toBe(200)
  expect(meterFor(workspace.id)).toBe(3)
})

it('counts a live site with no pages as one hosted page', async () => {
  const workspace = store.createPageWorkspace('Limits empty site')
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Root',
    markdown: 'Root.',
  })
  const siteId = await makeSite(workspace.id, root.id)
  await H.sitePages.POST(
    owner(`/api/sites/${siteId}/pages`, { method: 'POST', ...json({ pages: [] }) }),
    ctx(siteId),
  )

  const published = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(published.status).toBe(200)
  expect(meterFor(workspace.id)).toBe(1)
})

it('counts a page once when it is published alone and inside a live site', async () => {
  const workspace = store.createPageWorkspace('Limits one page twice')
  const pageId = await publishPage(workspace.id, 'Shared')
  expect(meterFor(workspace.id)).toBe(1)

  const siteId = await makeSite(workspace.id, pageId)
  const published = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(published.status).toBe(200)
  expect(meterFor(workspace.id)).toBe(1)
})

it('refuses a page list that would pass the cap on a live site, and sets nothing', async () => {
  const workspace = store.createPageWorkspace('Limits live site list')
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Root',
    markdown: 'Root.',
  })
  const siteId = await makeSite(workspace.id, root.id)
  const published = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(published.status).toBe(200)
  // The live site's root plus four standalone pages fill the free plan exactly.
  for (let i = 1; i <= 4; i += 1) await publishPage(workspace.id, `Standalone ${i}`)
  expect(meterFor(workspace.id)).toBe(5)

  const extra = [1, 2].map(
    (i) =>
      store.createStoredPage({
        workspaceId: workspace.id,
        parentId: root.id,
        title: `Extra ${i}`,
        markdown: `Extra ${i}.`,
      }).id,
  )
  const refused = await H.sitePages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: [root.id, ...extra].map((pageId) => ({ pageId })) }),
    }),
    ctx(siteId),
  )
  expect(refused.status).toBe(403)
  const body = (await refused.json()) as {
    code: string
    detail: { limitKey: string; usage: number; limit: number }
  }
  expect(body.code).toBe('plan.limit.exceeded')
  expect(body.detail.limitKey).toBe('published_pages')
  expect(body.detail.usage).toBe(5)
  expect(body.detail.limit).toBe(5)
  // A refusal changes nothing: the include list is the one it had (ENT-003 rule 2).
  expect(store.sitesRepo.sitePageIds(siteId)).toEqual([root.id])
})

it('charges nothing for a page a live site adds that already answers on its own', async () => {
  const workspace = store.createPageWorkspace('Limits site list union')
  const standalone = await publishPage(workspace.id, 'Standalone 1')
  for (let i = 2; i <= 4; i += 1) await publishPage(workspace.id, `Standalone ${i}`)
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Root',
    markdown: 'Root.',
  })
  const siteId = await makeSite(workspace.id, root.id)
  const published = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(published.status).toBe(200)
  expect(meterFor(workspace.id)).toBe(5)

  // One hosted page whether it answers alone or inside the site, so the list costs nothing and a
  // workspace at its cap can still be edited.
  const set = await H.sitePages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: [{ pageId: root.id }, { pageId: standalone }] }),
    }),
    ctx(siteId),
  )
  expect(set.status).toBe(200)
  expect(meterFor(workspace.id)).toBe(5)
})
