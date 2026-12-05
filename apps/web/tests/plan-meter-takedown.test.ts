/**
 * The published-pages meter follows a takedown (USE-001 rules 4 and 8; ENT-003).
 *
 * The stored level is rewritten on every path that changes the rows: an owner unpublishing a page,
 * an owner unpublishing a site, and an expiry sweep on a public read, which is the one takedown with
 * no owner behind it. Without this the usage screen keeps showing a page that stopped answering, and
 * that is the number an owner argues with.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'plan-takedown-')), 'takedown.db')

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
  pages: typeof import('@/server/handlers/pages/route')
  linkAccess: typeof import('@/server/handlers/pages/[id]/link-access/route')
  pagePublish: typeof import('@/server/handlers/pages/[id]/publish/route')
  sites: typeof import('@/server/handlers/sites/route')
  sitePages: typeof import('@/server/handlers/sites/[id]/pages/route')
  sitePublish: typeof import('@/server/handlers/sites/[id]/publish/route')
  siteUnpublish: typeof import('@/server/handlers/sites/[id]/unpublish/route')
  publicPage: typeof import('@/server/handlers/public/pages/[token]/route')
  readings: typeof import('@/server/usage-readings')
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    pages: await import('@/server/handlers/pages/route'),
    linkAccess: await import('@/server/handlers/pages/[id]/link-access/route'),
    pagePublish: await import('@/server/handlers/pages/[id]/publish/route'),
    sites: await import('@/server/handlers/sites/route'),
    sitePages: await import('@/server/handlers/sites/[id]/pages/route'),
    sitePublish: await import('@/server/handlers/sites/[id]/publish/route'),
    siteUnpublish: await import('@/server/handlers/sites/[id]/unpublish/route'),
    publicPage: await import('@/server/handlers/public/pages/[token]/route'),
    readings: await import('@/server/usage-readings'),
  }
})

async function publishPage(
  workspaceId: string,
  title: string,
): Promise<{ pageId: string; token: string }> {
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
  // The address is only known in the moment it is minted; a stored row reads back with no token.
  const token = ((await res.json()) as { publish: { token: string | null } }).publish.token ?? ''
  expect(token).not.toBe('')
  return { pageId: doc.id as string, token }
}

/** The stored meter row the usage screen reads, in the current cycle. */
function storedMeter(workspaceId: string): number | undefined {
  const cycle = H.readings.currentCycleByLimit('UTC', new Date().toISOString()).published_pages
  return store.readMeter({ workspaceId, limitKey: 'published_pages', windowStart: cycle })?.value
}

it('rewrites the level when the owner unpublishes a page', async () => {
  const workspace = store.createPageWorkspace('Takedown pages')
  const published = []
  for (let i = 1; i <= 3; i += 1) published.push(await publishPage(workspace.id, `Page ${i}`))
  expect(storedMeter(workspace.id)).toBe(3)

  const res = await H.pagePublish.DELETE(
    owner(`/api/pages/${published[0].pageId}/publish?workspaceId=${workspace.id}`, {
      method: 'DELETE',
      ...json({}),
    }),
    ctx(published[0].pageId),
  )
  expect(res.status).toBe(200)
  expect(storedMeter(workspace.id)).toBe(2)
})

it('rewrites the level when the owner unpublishes a site', async () => {
  const workspace = store.createPageWorkspace('Takedown site')
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Handbook',
    markdown: 'Welcome.',
  })
  const created = await (
    await H.sites.POST(
      owner('/api/sites', {
        method: 'POST',
        ...json({ workspaceId: workspace.id, rootPageId: root.id, title: 'Handbook' }),
      }),
    )
  ).json()
  const siteId: string = created.site.id
  await H.sitePages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: [{ pageId: root.id }] }),
    }),
    ctx(siteId),
  )
  const published = await H.sitePublish.POST(
    owner(`/api/sites/${siteId}/publish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(published.status).toBe(200)
  expect(storedMeter(workspace.id)).toBe(1)

  const taken = await H.siteUnpublish.POST(
    owner(`/api/sites/${siteId}/unpublish`, { method: 'POST' }),
    ctx(siteId),
  )
  expect(taken.status).toBe(200)
  expect(storedMeter(workspace.id)).toBe(0)
})

it('rewrites the level when an expiry sweep on a public read takes the page down', async () => {
  const workspace = store.createPageWorkspace('Takedown expiry')
  const { pageId, token } = await publishPage(workspace.id, 'Expiring')
  expect(storedMeter(workspace.id)).toBe(1)

  // The sweep is the only takedown with no owner behind it: the address is read after its date.
  const record = store.getPublishedPage(pageId)!
  store.savePublishedPage({ ...record, expiresAt: Date.now() - 1000 })

  const res = await H.publicPage.GET(
    new Request(`http://localhost/api/public/pages/${token}`, {
      headers: { 'x-forwarded-for': '203.0.113.9' },
    }),
    { params: Promise.resolve({ token }) },
  )
  expect(res.status).toBe(404)
  expect(storedMeter(workspace.id)).toBe(0)
})
