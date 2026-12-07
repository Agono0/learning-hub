/**
 * Site access modes (spec 14.4 SIT-002), driven against a temp SQLite database.
 *
 * Covers the mode endpoint and its audit row, the edit to view confirmation the server enforces,
 * the proof that play and view mode write nothing, and the guarantee that a page whose index row
 * carries an access rule is hidden from every public surface. No page-level rule exists in the
 * first release (SIT-002 rule 4), so the last group writes the rule by hand to prove the surfaces
 * already refuse it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sites-mode-')), 'mode.db')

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
  mode: typeof import('@/server/handlers/sites/[id]/mode/route')
  pages: typeof import('@/server/handlers/sites/[id]/pages/route')
  publish: typeof import('@/server/handlers/sites/[id]/publish/route')
  publicSite: typeof import('@/server/handlers/s/[publicId]/route')
  search: typeof import('@/server/handlers/s/[publicId]/search/route')
  plain: typeof import('@/server/handlers/s/[publicId]/plain/route')
  plainSearch: typeof import('@/server/handlers/s/[publicId]/plain/search/route')
}

let store: Store
let H: Handlers
let siteId = ''
let publicId = ''
let actorId = ''
const pageIds: string[] = []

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

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    site: await import('@/server/handlers/sites/[id]/route'),
    mode: await import('@/server/handlers/sites/[id]/mode/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    publicSite: await import('@/server/handlers/s/[publicId]/route'),
    search: await import('@/server/handlers/s/[publicId]/search/route'),
    plain: await import('@/server/handlers/s/[publicId]/plain/route'),
    plainSearch: await import('@/server/handlers/s/[publicId]/plain/search/route'),
  }
  const workspace = store.createPageWorkspace('Modes')
  paidPlan(workspace.id)
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Handbook',
    markdown: 'Welcome to the handbook.',
  })
  pageIds.push(root.id)
  // Eight pages is the minimum for a site to offer search at all (NAV-002 rule 9).
  for (let i = 1; i < 8; i += 1) {
    pageIds.push(
      store.createStoredPage({
        workspaceId: workspace.id,
        title: `Chapter ${i}`,
        markdown: `Body of chapter ${i}.`,
        parentId: root.id,
      }).id,
    )
  }
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId: workspace.id, rootPageId: root.id, title: 'Handbook site' }),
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
  const { resolvePrincipal } = await import('@/lib/auth')
  const resolved = resolvePrincipal(owner('/api/sites'))
  actorId = resolved.ok ? resolved.principal.actorId : ''
})

const setMode = (body: unknown, id = siteId) =>
  H.mode.PATCH(owner(`/api/sites/${id}/mode`, { method: 'PATCH', ...json(body) }))
const readMode = () => store.sitesRepo.getSite(siteId)?.mode
const modeAudit = () =>
  store
    .getDb()
    .select()
    .from(store.pageAuditLog)
    .where(
      and(
        eq(store.pageAuditLog.pageId, siteId),
        eq(store.pageAuditLog.action, 'site.mode.changed'),
      ),
    )
    .all()

describe('PATCH /api/sites/:id/mode', () => {
  it('refuses a request with no credential, an unknown site and an unknown mode', async () => {
    const anon = await H.mode.PATCH(
      new Request(url(`/api/sites/${siteId}/mode`), { method: 'PATCH', ...json({ mode: 'play' }) }),
    )
    expect(anon.status).toBe(401)
    expect((await setMode({ mode: 'play' }, 'site_nope')).status).toBe(404)
    expect((await setMode({ mode: 'admin' })).status).toBe(400)
    // The body takes the mode and the confirmation only; the editor list has its own route.
    expect((await setMode({ mode: 'play', editors: ['x'] })).status).toBe(400)
    expect(readMode()).toBe('view')
  })

  it('changes the mode and records who changed it, from what, to what', async () => {
    const res = await setMode({ mode: 'play' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { changed: boolean; site: { mode: string } }
    expect(body.changed).toBe(true)
    expect(body.site.mode).toBe('play')
    const rows = modeAudit()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.detail).toBe('view->play')
    expect(rows[0]!.actorId).toBe(actorId)
  })

  it('writes nothing when the site already has that mode', async () => {
    const res = await setMode({ mode: 'play' })
    expect(res.status).toBe(200)
    expect(((await res.json()) as { changed: boolean }).changed).toBe(false)
    expect(modeAudit()).toHaveLength(1)
  })

  it('asks for confirmation before edit becomes view, and changes nothing without it', async () => {
    expect((await setMode({ mode: 'edit' })).status).toBe(200)
    const refused = await setMode({ mode: 'view' })
    expect(refused.status).toBe(409)
    expect(readMode()).toBe('edit')
    // The same rule holds through the general PATCH, so there is no way around it.
    const viaSite = await H.site.PATCH(
      owner(`/api/sites/${siteId}`, { method: 'PATCH', ...json({ mode: 'view' }) }),
    )
    expect(viaSite.status).toBe(409)
    expect(readMode()).toBe('edit')
    const before = modeAudit().length
    const confirmed = await setMode({ mode: 'view', confirmSwitchToView: true })
    expect(confirmed.status).toBe(200)
    expect(readMode()).toBe('view')
    expect(modeAudit()).toHaveLength(before + 1)
  })

  it('does not ask when the switch is not edit to view', async () => {
    expect((await setMode({ mode: 'play' })).status).toBe(200)
    expect((await setMode({ mode: 'view' })).status).toBe(200)
  })

  it('leaves the mode as it was when the audit row cannot be written', async () => {
    const raw = store.getDb().$client as { exec: (sql: string) => void }
    raw.exec(
      `CREATE TRIGGER mode_audit_fails BEFORE INSERT ON page_audit_log
       WHEN NEW.action = 'site.mode.changed' BEGIN SELECT RAISE(ABORT, 'audit down'); END`,
    )
    try {
      const res = await setMode({ mode: 'play' })
      expect(res.status).toBe(500)
      expect(readMode()).toBe('view')
    } finally {
      raw.exec('DROP TRIGGER mode_audit_fails')
    }
  })

  it('keeps the editor list when the mode changes, and the list is not in the response of a refusal', async () => {
    await H.site.PATCH(
      owner(`/api/sites/${siteId}`, { method: 'PATCH', ...json({ editors: [actorId] }) }),
    )
    expect((await setMode({ mode: 'edit' })).status).toBe(200)
    expect(store.sitesRepo.listEditors(siteId)).toEqual([actorId])
    const refused = await setMode({ mode: 'view' })
    expect(refused.status).toBe(409)
    expect(JSON.stringify(await refused.json())).not.toContain(actorId)
    await setMode({ mode: 'view', confirmSwitchToView: true })
  })
})

/** Every row in every table, so a write anywhere shows as a different number. */
function totalRows(): number {
  const raw = store.getDb().$client as {
    prepare: (sql: string) => {
      all: () => Record<string, unknown>[]
      get: () => Record<string, unknown>
    }
  }
  const tables = raw
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
    .all() as { name: string }[]
  return tables.reduce(
    (sum, { name }) =>
      sum + Number((raw.prepare(`SELECT count(*) AS n FROM "${name}"`).get() as { n: number }).n),
    0,
  )
}

describe('play and view mode write nothing (SIT-002 rules 1, 2 and 7)', () => {
  for (const mode of ['view', 'play'] as const) {
    it(`a visitor reading, searching and filtering a ${mode} site creates no row`, async () => {
      await setMode({ mode })
      const before = totalRows()
      const page = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
      expect(page.status).toBe(200)
      expect(((await page.json()) as { site: { mode: string } }).site.mode).toBe(mode)
      const found = await H.search.GET(new Request(url(`/api/s/${publicId}/search?q=chapter`)))
      expect(found.status).toBe(200)
      const plain = await H.plain.GET(new Request(url(`/api/s/${publicId}/plain`)))
      expect(plain.status).toBe(200)
      const floor = await H.plainSearch.GET(
        new Request(url(`/api/s/${publicId}/plain/search?q=chapter`)),
      )
      expect(floor.status).toBe(200)
      expect(totalRows()).toBe(before)
    })
  }

  it('an edit-mode site is not editable by the link alone: no public route accepts a write', async () => {
    await setMode({ mode: 'edit' })
    const before = totalRows()
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
    expect(res.status).toBe(200)
    expect(totalRows()).toBe(before)
    const handler = H.publicSite as unknown as Record<string, unknown>
    expect(Object.keys(handler).filter((k) => /^(POST|PATCH|PUT|DELETE)$/.test(k))).toEqual([])
    await setMode({ mode: 'view', confirmSwitchToView: true })
  })
})

describe('a page whose index row carries an access rule reaches no public surface', () => {
  let slug = ''
  let otherSlug = ''

  beforeAll(() => {
    const docs = store.siteNavRepo.listSearchDocs(siteId)
    slug = docs.find((d) => d.title === 'Chapter 3')!.slug
    otherSlug = docs.find((d) => d.title === 'Chapter 4')!.slug
  })

  const searchHits = async (q: string) =>
    (
      (await (
        await H.search.GET(new Request(url(`/api/s/${publicId}/search?q=${encodeURIComponent(q)}`)))
      ).json()) as { results: { slug: string }[] }
    ).results.map((r) => r.slug)

  it('before the rule, the page is found, served and listed (the filter has something to act on)', async () => {
    expect(store.sitesRepo.restrictedSlugs(siteId).size).toBe(0)
    expect(await searchHits('chapter 3')).toContain(slug)
    const read = await H.publicSite.GET(new Request(url(`/api/s/${publicId}?path=${slug}`)))
    expect(read.status).toBe(200)
  })

  it('with the rule, search, the page read, the menu and the no-script floor all drop it', async () => {
    store
      .getDb()
      .update(store.siteSearchDocs)
      .set({ accessRule: 'members-only' })
      .where(and(eq(store.siteSearchDocs.siteId, siteId), eq(store.siteSearchDocs.slug, slug)))
      .run()
    expect([...store.sitesRepo.restrictedSlugs(siteId)]).toEqual([slug])

    // The indexed search never lists it, and still lists its neighbour.
    const hits = await searchHits('chapter')
    expect(hits).not.toContain(slug)
    expect(hits).toContain(otherSlug)

    // The page read answers like a page that is not in the site.
    const read = await H.publicSite.GET(new Request(url(`/api/s/${publicId}?path=${slug}`)))
    expect(read.status).toBe(404)
    expect(
      (await H.publicSite.GET(new Request(url(`/api/s/${publicId}?path=${otherSlug}`)))).status,
    ).toBe(200)

    // The menu does not name it.
    const home = (await (
      await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
    ).json()) as {
      site: { nav: { slug: string }[] }
    }
    expect(JSON.stringify(home.site.nav)).not.toContain(slug)

    // The no-script floor reads pages through the same public read, so it cannot show it either.
    const floor = await (
      await H.plainSearch.GET(
        new Request(
          url(`/api/s/${publicId}/plain/search?q=${encodeURIComponent('Body of chapter 3')}`),
        ),
      )
    ).text()
    expect(floor).not.toContain('Chapter 3')
    const plainPage = await H.plain.GET(new Request(url(`/api/s/${publicId}/plain?path=${slug}`)))
    expect(plainPage.status).toBe(404)
  })

  it('a restricted home page leaves nothing to serve as the site root', async () => {
    const docs = store.siteNavRepo.listSearchDocs(siteId)
    const rootSlug = docs.find((d) => d.title === 'Handbook')!.slug
    store
      .getDb()
      .update(store.siteSearchDocs)
      .set({ accessRule: 'members-only' })
      .where(and(eq(store.siteSearchDocs.siteId, siteId), eq(store.siteSearchDocs.slug, rootSlug)))
      .run()
    const home = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
    // The root is gone, so the first page left is served, never the restricted one.
    if (home.status === 200) {
      const body = (await home.json()) as { site: { page: { slug: string } } }
      expect(body.site.page.slug).not.toBe(rootSlug)
    }
  })
})
