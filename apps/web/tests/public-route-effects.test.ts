/**
 * A public route's reason is a claim; this checks the claim against the database (#3476).
 *
 * `every-route-requires-a-principal.test.ts` skips every public route, and the only thing it asserts
 * about one is that its reason is longer than 40 characters. A reason that says "nothing here
 * writes" therefore passes whether or not the route writes.
 *
 * This runs a public GET against a fresh database holding one live fixture and compares a snapshot
 * of every table before and after. The snapshot is every row of every table, so an audit row, a
 * meter row or a counter all count. A canary (a public POST that is known to write) proves the
 * snapshot can see a write at all, so the test cannot pass because the snapshot is blind.
 *
 * Every public route with a GET has a probe, and the suite fails when a new one has none, so a route
 * cannot be public and unwatched by accident. There is no exceptions list.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { en as panelsEn } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { en as studiosEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { en as builderEn } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder'
import { en as settingsEn } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as formsEn } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'
import { PUBLIC_ROUTES } from '@learning-hub/core'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'public-effects-')), 'effects.db')

const here = dirname(fileURLToPath(import.meta.url))
const APP = resolve(here, '../app')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const owner = (p: string, init: RequestInit = {}) =>
  new Request(`http://localhost${p}`, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) })
const tokenCtx = (token: string) => ({ params: Promise.resolve({ token }) })
const anon = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost${path}`, {
    ...init,
    headers: {
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(init.headers as Record<string, string> | undefined),
    },
  })

let store: typeof import('@learning-hub/db')
let token = ''

/** Every row of every table, as one string per table, so a changed value counts and not only a count. */
function snapshot(): Record<string, string> {
  const raw = store.getDb().$client as {
    prepare: (sql: string) => { all: () => Record<string, unknown>[] }
  }
  const tables = raw
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
    .all() as { name: string }[]
  const out: Record<string, string> = {}
  for (const { name } of tables) {
    out[name] = JSON.stringify(raw.prepare(`SELECT * FROM "${name}"`).all())
  }
  return out
}

function changedTables(before: Record<string, string>, after: Record<string, string>): string[] {
  return Object.keys(after)
    .filter((name) => before[name] !== after[name])
    .sort()
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  const pages = await import('@/server/handlers/pages/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const publish = await import('@/server/handlers/pages/[id]/publish/route')
  const workspace = store.createPageWorkspace('Public effects')
  // The free plan allows 5 published pages and the site fixture publishes 10, so the publish answers
  // 403 plan.limit.exceeded before any public route is probed. This fixture takes the paid plan
  // (unlimited published pages) before anything is published into the workspace.
  store.saveEntitlementInputs({
    workspaceId: workspace.id,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  const scope = `workspaceId=${workspace.id}`
  const doc = (
    await (
      await pages.POST(
        owner(`/api/pages?${scope}`, {
          method: 'POST',
          ...json({
            title: panelsEn['designerPanels.option.live'],
            markdown: `# ${panelsEn['designerPanels.option.live']}\n`,
          }),
        }),
      )
    ).json()
  ).page
  await linkAccess.POST(
    owner(`/api/pages/${doc.id}/link-access?${scope}`, {
      method: 'POST',
      ...json({ state: 'anyone' }),
    }),
    idCtx(doc.id),
  )
  const res = await publish.POST(
    owner(`/api/pages/${doc.id}/publish?${scope}`, { method: 'POST', ...json({}) }),
    idCtx(doc.id),
  )
  expect(res.status).toBe(200)
  token = ((await res.json()) as { publish: { token: string | null } }).publish.token ?? ''
  expect(token).not.toBe('')
  await seedRest(workspace.id)
})

/** Everything the other public routes need to answer a live request instead of a 404. */
const fx = {
  formPublicId: '',
  fieldId: '',
  draftToken: 'draft-token-0001',
  submissionToken: '',
  uploadHash: '',
  sitePublicId: '',
  siteId: '',
  workspaceId: '',
  siteRootId: '',
  databaseId: '',
  assetPath: '',
  feedToken: '',
  shareToken: '',
  courseShareToken: '',
  inviteToken: '',
  planShareToken: '',
  certCode: '',
  examCode: '',
}

async function seedRest(workspaceId: string): Promise<void> {
  const { getDb } = store
  const { newFeedToken } = await import('@learning-hub/core/calendar-feed')
  // A published form with one field, a saved draft, a confirmed submission and one upload.
  const formsH = await import('@/server/handlers/forms/route')
  const fieldsH = await import('@/server/handlers/forms/[id]/fields/route')
  const publishH = await import('@/server/handlers/forms/[id]/publish/route')
  const draftH = await import('@/server/handlers/forms/[id]/draft/route')
  const submitH = await import('@/server/handlers/f/[publicId]/submit/route')
  const form = (await (
    await formsH.POST(
      owner('/api/forms', {
        method: 'POST',
        ...json({
          databaseId: 'db-fx',
          workspaceId,
          ownerId: ownerActorId(),
          title: 'Signup',
          properties: [
            {
              id: 'p1',
              name: studiosEn['s4r.tags.01'],
              type: 'text',
              config: {},
              position: 'a',
              deletedAt: null,
            },
          ],
        }),
      }),
    )
  ).json()) as { id: string }
  const field = (await (
    await fieldsH.POST(
      owner(`/api/forms/${form.id}/fields`, {
        method: 'POST',
        ...json({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
      }),
    )
  ).json()) as { id: string }
  fx.fieldId = field.id
  const pub = (await (
    await publishH.POST(
      owner(`/api/forms/${form.id}/publish`, {
        method: 'POST',
        ...json({ actorId: ownerActorId() }),
      }),
    )
  ).json()) as { publicId: string }
  fx.formPublicId = pub.publicId
  await draftH.POST(
    owner(`/api/forms/${form.id}/draft`, {
      method: 'POST',
      ...json({ token: fx.draftToken, answers: { [field.id]: 'half' } }),
    }),
    idCtx(form.id),
  )
  const submitted = (await (
    await submitH.POST(
      anon(`/api/f/${pub.publicId}/submit`, {
        method: 'POST',
        ...json({ answers: { [field.id]: 'Sara' } }),
      }),
      { params: Promise.resolve({ publicId: pub.publicId }) },
    )
  ).json()) as { token: string }
  fx.submissionToken = submitted.token
  fx.uploadHash = 'a'.repeat(64)
  store.storeUpload(
    form.id,
    'note.txt',
    { mime: 'text/plain', hash: fx.uploadHash, bytes: 2 },
    Buffer.from('hi').toString('base64'),
  )

  // A published site, published through the publish route so its search index is built the way
  // production builds it, with eight pages (search is offered from SEARCH_MIN_PAGES), a database
  // and an indexable flag.
  const sitesH = await import('@/server/handlers/sites/[id]/assets/route')
  const publishSiteH = await import('@/server/handlers/sites/[id]/publish/route')
  const db = store.createStoredDatabase({ workspaceId, title: 'Reading list' })
  fx.databaseId = db.id
  const root = store.createStoredPage({ workspaceId, title: 'Handbook', markdown: 'Welcome.' })
  for (let i = 0; i < 8; i++)
    store.createStoredPage({
      workspaceId,
      title: `Chapter ${i}`,
      markdown: 'Welcome.',
      parentId: root.id,
    })
  store.changeStoredPageTree(db.pageId, workspaceId, { kind: 'move', parentId: root.id })
  const site = store.sitesRepo.createSite({ workspaceId, rootPageId: root.id, title: 'Wiki' })
  store.sitesRepo.setSitePages(site.id, [
    { pageId: root.id, includeChildren: true },
    { pageId: db.pageId, includeChildren: false },
  ])
  store.sitesRepo.updateSite(site.id, { indexable: true })
  const titleProp = db.properties.find((p) => p.type === 'title')!.id
  store.sitesRepo.setSiteDatabase(site.id, {
    databaseId: db.id,
    viewId: db.defaultViewId,
    columns: [titleProp],
  } as never)
  fx.siteId = site.id
  fx.workspaceId = workspaceId
  fx.siteRootId = root.id
  const published = (await (
    await publishSiteH.POST(owner(`/api/sites/${site.id}/publish`, { method: 'POST' }))
  ).json()) as { site: { publicId: string } }
  fx.sitePublicId = published.site.publicId
  const png = Uint8Array.from(
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64',
    ),
  )
  const upload = new FormData()
  upload.set('file', new File([png], 'cover.png', { type: 'image/png' }))
  const asset = (await (
    await sitesH.POST(
      owner(`/api/sites/${site.id}/assets`, { method: 'POST', body: upload }),
      idCtx(site.id),
    )
  ).json()) as { asset: { path: string } }
  fx.assetPath = asset.asset.path

  // Link-held things: calendar feed, page share, course share, invite, plan share.
  fx.feedToken = newFeedToken()
  store.createFeedToken({ label: builderEn['template.canvas.phone'], token: fx.feedToken })
  const pageRow = store.createStoredPage({
    workspaceId,
    title: settingsEn['shell.navShort.shared'],
    markdown: 'x',
  })
  fx.shareToken = (
    await store.createShareLink({ pageId: pageRow.id, role: 'viewer', createdBy: 'u1' })
  ).token
  const d = getDb()
  const track = d
    .insert(store.tracks)
    .values({ title: formsEn['l7.forms.rating.shape.numbers'] })
    .returning()
    .all()[0]!
  const courseId = d
    .insert(store.courses)
    .values({ trackId: track.id, title: 'Fractions', createdAt: new Date().toISOString() })
    .returning()
    .all()[0]!.id
  fx.courseShareToken = store.createCourseShareLink({
    courseId,
    sharedBy: ownerActorId(),
    visibility: 'link',
  }).token
  const unit = d.insert(store.units).values({ courseId, title: 'Cells' }).returning().all()[0]!
  d.insert(store.lessons)
    .values({ unitId: unit.id, title: 'Membranes', completedAt: '2026-12-01T10:00:00.000Z' })
    .run()
  const planId = d
    .insert(store.studyPlans)
    .values({
      weeklyMinutes: 300,
      restDay: 6,
      plan: {
        weeks: 4,
        weeklyMinutes: 300,
        restDay: 6,
        blocks: [{ day: 0, minutes: 60, courseId, label: 'Bio' }],
      } as never,
    })
    .returning()
    .all()[0]!.id
  const planShare = await import('@/server/handlers/share/plan/route')
  fx.planShareToken = (
    (await (
      await planShare.POST(
        owner('/api/share/plan', { method: 'POST', ...json({ planId, mode: 'plan' }) }),
      )
    ).json()) as { token: string }
  ).token
  const inviteH = await import('@/server/handlers/workspaces/invites/route')
  const created = store.createWorkspace({
    name: 'Team',
    slug: 'inv-fx',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@team.com',
    creatorLanguage: 'en',
  })
  // The free plan seats one person, and the owner already holds it, so an invite into a freshly
  // created workspace answers 409 no_seat. This probe is about the invite link's own effects, so the
  // fixture takes a plan with no seat limit, the way the seat-cap tests do.
  store.saveEntitlementInputs({
    workspaceId: created.workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  const member = d
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  if (member.actorId === null)
    d.update(store.workspaceMembers).set({ actorId: ownerActorId() }).run()
  fx.inviteToken = (
    (await (
      await inviteH.POST(
        owner('/api/workspaces/invites', {
          method: 'POST',
          ...json({
            workspaceId: created.workspaceId,
            actorId: member.id,
            email: 'n@x.com',
            role: 'editor',
          }),
        }),
      )
    ).json()) as { token: string }
  ).token

  // A course certificate and an exam certificate, each by its code.
  const core = await import('@learning-hub/core/courses')
  const bytes = Array.from({ length: core.CERT_BODY_LENGTH }, (_, i) => (i * 7) % 32)
  fx.certCode = core.newCertificateCode(bytes)
  d.insert(store.certificates)
    .values({
      courseId,
      code: fx.certCode,
      issuedAt: '2026-05-01T00:00:00.000Z',
      snapshot: { examScore: 0.93, title: 'Fractions' },
    })
    .run()
  fx.examCode = 'ABCDEFGHJK'
  const raw = d.$client as { pragma: (s: string) => unknown }
  raw.pragma('foreign_keys = OFF')
  d.insert(store.examCertificates)
    .values({
      attemptId: 1,
      workspaceId,
      code: fx.examCode,
      examNameEn: settingsEn['shell.navShort.exam-sim'],
      examNameAr: settingsEn['shell.navShort.exam-sim'],
      issuerName: 'Issuer',
      points: 9,
      maxPoints: 10,
      fraction: 0.9,
      rule: 'single_sitting',
      issuedAt: '2026-05-01T00:00:00.000Z',
      issuedBy: 'owner',
    })
    .run()
  raw.pragma('foreign_keys = ON')
}

/** The public GETs this file exercises against a live fixture, keyed by their declared route. */
const rt = (publicId: string) => ({ params: Promise.resolve({ publicId }) })
const get =
  (path: string, ctx?: unknown, init: RequestInit = {}) =>
  async (mod: string) => {
    const m = (await import(/* @vite-ignore */ mod)) as { GET: Handler }
    return m.GET(anon(path, init), ctx)
  }
const H = '@/server/handlers/'

/** The public GETs this file exercises against a live fixture, keyed by their declared route. */
const PROBES: Record<string, () => Promise<Response>> = {
  // The installed app's share target is public because an OS share posts multipart and may arrive
  // while the app is signed out. GET is not the capability: the handoff id plus the owner cookie
  // POST set are, so a bare GET is a 404 and writes nothing.
  'capture/share-target': () => get('/capture/share-target')('../app/capture/share-target/route'),
  'api/public/pages/[token]': () =>
    get(`/api/public/pages/${token}`, tokenCtx(token))(`${H}public/pages/[token]/route`),
  'api/auth/pair': () => get('/api/auth/pair')(`${H}auth/pair/route`),
  'api/auth/setup': () => get('/api/auth/setup')(`${H}auth/setup/route`),
  'api/calendar.ics/[token]': () =>
    get(
      `/api/calendar.ics/${fx.feedToken}`,
      tokenCtx(fx.feedToken),
    )(`${H}calendar.ics/[token]/route`),
  'api/courses/shared/[token]': () =>
    get(
      `/api/courses/shared/${fx.courseShareToken}`,
      tokenCtx(fx.courseShareToken),
    )(`${H}courses/shared/[token]/route`),
  'api/embed/client.js': () => get('/api/embed/client.js')(`${H}embed/client.js/route`),
  'api/f/[publicId]': () =>
    get(`/api/f/${fx.formPublicId}`, rt(fx.formPublicId))(`${H}f/[publicId]/route`),
  'api/f/[publicId]/embed': () =>
    get(`/api/f/${fx.formPublicId}/embed`, rt(fx.formPublicId))(`${H}f/[publicId]/embed/route`),
  'api/f/[publicId]/plain': () =>
    get(`/api/f/${fx.formPublicId}/plain`, rt(fx.formPublicId))(`${H}f/[publicId]/plain/route`),
  'api/f/[publicId]/q/[fieldId]': () =>
    get(
      `/api/f/${fx.formPublicId}/q/${fx.fieldId}`,
      rt(fx.formPublicId),
    )(`${H}f/[publicId]/q/[fieldId]/route`),
  // `api/forms/draft/[token]` is gone: the resume route is `POST api/forms/draft` with the token in
  // the body (the handler says why - a token in a path reaches access logs and the referrer). A POST
  // has no GET for this suite to probe, so the retired key is deleted rather than repointed.
  'api/forms/submission/[token]': () =>
    get(
      `/api/forms/submission/${fx.submissionToken}`,
      tokenCtx(fx.submissionToken),
    )(`${H}forms/submission/[token]/route`),
  'api/forms/uploads/[hash]': () =>
    get(`/api/forms/uploads/${fx.uploadHash}`)(`${H}forms/uploads/[hash]/route`),
  'api/invites/[token]': () =>
    get(`/api/invites/${fx.inviteToken}`, tokenCtx(fx.inviteToken))(`${H}invites/[token]/route`),
  'api/platform/manifest': () => get('/api/platform/manifest')(`${H}platform/manifest/route`),
  'api/s/[publicId]': () =>
    get(`/api/s/${fx.sitePublicId}`, rt(fx.sitePublicId))(`${H}s/[publicId]/route`),
  'api/s/[publicId]/assets/[path]': () =>
    get(
      `/api/s/${fx.sitePublicId}/assets/${fx.assetPath}`,
      rt(fx.sitePublicId),
    )(`${H}s/[publicId]/assets/[path]/route`),
  'api/s/[publicId]/databases/[databaseId]': () =>
    get(
      `/api/s/${fx.sitePublicId}/databases/${fx.databaseId}`,
      rt(fx.sitePublicId),
    )(`${H}s/[publicId]/databases/[databaseId]/route`),
  'api/s/[publicId]/plain': () =>
    get(`/api/s/${fx.sitePublicId}/plain`, rt(fx.sitePublicId))(`${H}s/[publicId]/plain/route`),
  'api/s/[publicId]/plain/search': () =>
    get(
      `/api/s/${fx.sitePublicId}/plain/search?q=welcome`,
      rt(fx.sitePublicId),
    )(`${H}s/[publicId]/plain/search/route`),
  'api/s/[publicId]/robots.txt': () =>
    get(
      `/api/s/${fx.sitePublicId}/robots.txt`,
      rt(fx.sitePublicId),
    )(`${H}s/[publicId]/robots.txt/route`),
  'api/s/[publicId]/search': () =>
    get(
      `/api/s/${fx.sitePublicId}/search?q=welcome`,
      rt(fx.sitePublicId),
    )(`${H}s/[publicId]/search/route`),
  'api/s/[publicId]/sitemap.xml': () =>
    get(
      `/api/s/${fx.sitePublicId}/sitemap.xml`,
      rt(fx.sitePublicId),
    )(`${H}s/[publicId]/sitemap.xml/route`),
  'api/share/[token]': () =>
    get(`/api/share/${fx.shareToken}`, tokenCtx(fx.shareToken))(`${H}share/[token]/route`),
  'api/share/plan/view': () =>
    get(`/api/share/plan/view?token=${fx.planShareToken}&today=2027-02-01`)(
      `${H}share/plan/view/route`,
    ),
  'api/verify/certificate': () =>
    get(`/api/verify/certificate?code=${fx.certCode}`)(`${H}verify/certificate/route`),
  'api/verify/exam-certificate': () =>
    get(`/api/verify/exam-certificate?code=${fx.examCode}`)(`${H}verify/exam-certificate/route`),
}

/**
 * Writes a public GET is allowed to make, with the reason. The first read may write these tables and
 * no others, and the second read of the same address must write nothing, so a read is never a write
 * per request. Anything not named here is an unexplained write and fails the suite.
 */
const ALLOWED_FIRST_READ_WRITES: Record<string, { tables: string[]; why: string }> = {
  'api/calendar.ics/[token]': {
    tables: ['calendar_feed_tokens'],
    why: 'a feed records when it was last fetched, so the owner can see a stale subscription (touchFeedLastUsed); one row, sampled',
  },
  'api/share/[token]': {
    tables: ['share_links', 'workspace_audit_log'],
    why: 'a sampled last-used stamp, at most one write per window, documented in the repo; the second read writes nothing',
  },
}

/** Routes that answer something other than 200 to a bare request, and why. */
const EXPECTED_STATUS: Record<string, { status: number; why: string }> = {
  'capture/share-target': {
    status: 404,
    why: 'a GET with no handoff id is answered 404 unknown handoff: the id and the owner cookie are the capability',
  },
  'api/auth/setup': {
    status: 403,
    why: 'native first-run set-up answers only a request the hub worker marked in-process; a bare request is refused',
  },
}

describe('public GET routes write nothing a live fixture can show', () => {
  for (const [path, run] of Object.entries(PROBES)) {
    it(`${path} answers a live fixture and changes no table beyond what it declares`, async () => {
      const allowed = ALLOWED_FIRST_READ_WRITES[path]?.tables ?? []
      const before = snapshot()
      const first = await run()
      expect(first.status, `${path} answers the live fixture`).toBe(
        EXPECTED_STATUS[path]?.status ?? 200,
      )
      const afterFirst = snapshot()
      const unexplained = changedTables(before, afterFirst).filter((t) => !allowed.includes(t))
      expect(unexplained, `${path} wrote tables its declaration does not name`).toEqual([])
      await run()
      expect(changedTables(afterFirst, snapshot()), `${path} wrote again on a repeat read`).toEqual(
        [],
      )
    })
  }

  it('a published site writes no search index on a read after an edit', async () => {
    // The site read only reads the index: publishing writes it and the search answer refreshes it,
    // so an edited page is not re-indexed by a visitor's read (NAV-002 rule 8 is served there now).
    const mod = await import('@/server/handlers/s/[publicId]/route')
    const get = () => (mod.GET as Handler)(anon(`/api/s/${fx.sitePublicId}`), rt(fx.sitePublicId))
    store.updateStoredPage(fx.siteRootId, fx.workspaceId, { markdown: 'Welcome, edited.' })
    const before = snapshot()
    expect((await get()).status).toBe(200)
    const afterFirst = snapshot()
    // Declared, not a defect: the two page tables are the documented lazy block migration, not
    // something the site does. A body write (createStoredPage, updateStoredPage) clears the page's
    // block rows and blocks_migrated_at (invalidatePageBlocks); the next getStoredPage copies the
    // JSON body back into rows (migrateLocked), once. Every page read after any body write does
    // this, with no site involved. Named here so a fourth table cannot join them.
    expect(changedTables(before, afterFirst)).toEqual([
      'workspace_blocks',
      'workspace_page_bodies',
    ])
    expect((await get()).status).toBe(200)
    expect(changedTables(afterFirst, snapshot())).toEqual([])
  })

  it('the snapshot sees a write: a public report changes a table', async () => {
    const mod = await import('@/server/handlers/public/pages/[token]/report/route')
    const before = snapshot()
    const res = await (mod.POST as Handler)(
      anon(`/api/public/pages/${token}/report`, {
        method: 'POST',
        ...json({ reason: 'spam' }),
      }),
      tokenCtx(token),
    )
    expect(res.status, await res.clone().text()).toBeLessThan(300)
    expect(changedTables(before, snapshot()).length).toBeGreaterThan(0)
  })
})

/** Declared public routes whose handler module exports a GET. */
function publicGets(): string[] {
  return Object.keys(PUBLIC_ROUTES)
    .filter((path) => {
      const shim = join(APP, path, 'route.ts')
      const source = readFileSync(shim, 'utf8')
      return /\bGET\b/.test(source)
    })
    .sort()
}

describe('every public GET is probed', () => {
  it('has no public GET route without a probe', () => {
    const covered = new Set(Object.keys(PROBES))
    expect(
      publicGets().filter((path) => !covered.has(path)),
      'a public GET with no probe: add one to PROBES; there is no list of exceptions',
    ).toEqual([])
  })

  it('probes only routes that are public and have a GET', () => {
    const gets = new Set(publicGets())
    expect(Object.keys(PROBES).filter((path) => !gets.has(path))).toEqual([])
  })
})
