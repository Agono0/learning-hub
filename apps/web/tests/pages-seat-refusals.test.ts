/**
 * The seat refusal, route by route, across the pages directory (#5172).
 *
 * #5172's third case assumed a caller with no seat in the workspace answers 403 `wrong_workspace`.
 * A session cannot exist without a seat (`issueMemberSession` refuses to mint one), so the case that
 * can be constructed is the one driven here: a member whose seat is in one workspace naming another
 * workspace's id. What refuses them is `requireWorkspaceMember`
 * (`apps/web/src/lib/auth.ts:276-277`), reached from `pageScope`
 * (`apps/web/src/server/handlers/pages/route.ts:106`). Every handler in this directory calls
 * `pageScope` before it reads a query or a body, so the refusal does not depend on the request being
 * well-formed - which is why the requests below carry nothing but the workspace id.
 *
 * The one route that refuses earlier is `pages/slugs`: it calls `requirePrincipal(req)` without
 * `allowMember` (`slugs/route.ts:21`), so a member session is turned away at the member arm with
 * `not_owner` before the seat check runs. That is recorded per route rather than smoothed over.
 *
 * Each case drives the real handler against a scratch database, as `member-seat-refusals.test.ts`
 * does. Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/pages-seat-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-pages-seat-refusals-')),
  'db.sqlite',
)

/** The actor that holds a seat in `home` and none in `other`. */
const MEMBER = 'actor-pages-seat-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    slugs: (await import('@/server/handlers/pages/slugs/route')) as unknown as RouteModule,
    linkAll: (await import('@/server/handlers/pages/[id]/mentions/link-all/route')) as unknown as RouteModule,
    scanMentions: (await import('@/server/handlers/pages/[id]/mentions/scan/route')) as unknown as RouteModule,
    unread: (await import('@/server/handlers/pages/[id]/unread/route')) as unknown as RouteModule,
    duplicate: (await import('@/server/handlers/pages/[id]/duplicate/route')) as unknown as RouteModule,
    surgery: (await import('@/server/handlers/pages/[id]/surgery/route')) as unknown as RouteModule,
    seen: (await import('@/server/handlers/pages/[id]/seen/route')) as unknown as RouteModule,
    headingAnchors: (await import('@/server/handlers/pages/[id]/heading-anchors/route')) as unknown as RouteModule,
    externalLinks: (await import('@/server/handlers/pages/[id]/external-links/route')) as unknown as RouteModule,
    pageSlug: (await import('@/server/handlers/pages/[id]/slug/route')) as unknown as RouteModule,
    relationsView: (await import('@/server/handlers/pages/[id]/relations-view/route')) as unknown as RouteModule,
    changes: (await import('@/server/handlers/pages/[id]/changes/route')) as unknown as RouteModule,
    historyRepair: (await import('@/server/handlers/pages/[id]/history/repair/route')) as unknown as RouteModule,
    historyRetention: (await import('@/server/handlers/pages/[id]/history/retention/route')) as unknown as RouteModule,
    historyExport: (await import('@/server/handlers/pages/[id]/history/[version]/export/route')) as unknown as RouteModule,
    historyCompany: (await import('@/server/handlers/pages/[id]/history/company/route')) as unknown as RouteModule,
    preview: (await import('@/server/handlers/pages/[id]/preview/route')) as unknown as RouteModule,
    related: (await import('@/server/handlers/pages/[id]/related/route')) as unknown as RouteModule,
    relatedHidden: (await import('@/server/handlers/pages/[id]/related/hidden/route')) as unknown as RouteModule,
    relations: (await import('@/server/handlers/pages/[id]/relations/route')) as unknown as RouteModule,
    bulk: (await import('@/server/handlers/pages/bulk/route')) as unknown as RouteModule,
    graphExport: (await import('@/server/handlers/pages/graph/export/route')) as unknown as RouteModule,
    humanId: (await import('@/server/handlers/pages/human-id/route')) as unknown as RouteModule,
    trash: (await import('@/server/handlers/pages/trash/route')) as unknown as RouteModule,
    newSettings: (await import('@/server/handlers/pages/new-settings/route')) as unknown as RouteModule,
    deadEnds: (await import('@/server/handlers/pages/dead-ends/route')) as unknown as RouteModule,
  }
})

/** Two page workspaces; the member is seated in the first only. */
function twoWorkspaces() {
  const home = store.createPageWorkspace('Pages seat home').id
  const other = store.createPageWorkspace('Pages seat other').id
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token
  return { home, other, token }
}

const memberReq = (token: string, path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const codeOf = async (res: Response): Promise<unknown> =>
  ((await res.json()) as { code?: unknown }).code

interface SeatCase {
  /** The route as the handler comment names it. */
  route: string
  /** Key in `H`. */
  mod: string
  method: string
  /** Path after `/api/`. */
  path: string
  /** Path parameters, for the `[id]` routes. */
  params?: Record<string, string>
  /** The code the guard produces for a member session, and where the guard is. */
  code: string
  guard: string
}

const PAGE = 'page-seat-probe-1'

const CASES: SeatCase[] = [
  {
    route: '/api/pages/slugs',
    mod: 'slugs',
    method: 'GET',
    path: 'pages/slugs',
    code: 'not_owner',
    guard: 'requirePrincipal without allowMember, slugs/route.ts:21, before pageScope at :22',
  },
  { route: '/api/pages/[id]/mentions/link-all', mod: 'linkAll', method: 'POST', path: `pages/${PAGE}/mentions/link-all`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, link-all/route.ts:45' },
  { route: '/api/pages/[id]/mentions/scan', mod: 'scanMentions', method: 'POST', path: `pages/${PAGE}/mentions/scan`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, scan/route.ts:23' },
  { route: '/api/pages/[id]/unread', mod: 'unread', method: 'GET', path: `pages/${PAGE}/unread`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, unread/route.ts:36' },
  { route: '/api/pages/[id]/duplicate', mod: 'duplicate', method: 'POST', path: `pages/${PAGE}/duplicate`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, duplicate/route.ts:39' },
  { route: '/api/pages/[id]/surgery', mod: 'surgery', method: 'GET', path: `pages/${PAGE}/surgery`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, surgery/route.ts:119' },
  { route: '/api/pages/[id]/seen', mod: 'seen', method: 'POST', path: `pages/${PAGE}/seen`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, seen/route.ts:23' },
  { route: '/api/pages/[id]/heading-anchors', mod: 'headingAnchors', method: 'GET', path: `pages/${PAGE}/heading-anchors`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, heading-anchors/route.ts:44' },
  { route: '/api/pages/[id]/external-links', mod: 'externalLinks', method: 'GET', path: `pages/${PAGE}/external-links`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, external-links/route.ts:143' },
  { route: '/api/pages/[id]/slug', mod: 'pageSlug', method: 'GET', path: `pages/${PAGE}/slug`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, slug/route.ts:25' },
  { route: '/api/pages/[id]/relations-view', mod: 'relationsView', method: 'GET', path: `pages/${PAGE}/relations-view`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, relations-view/route.ts:26' },
  { route: '/api/pages/[id]/changes', mod: 'changes', method: 'GET', path: `pages/${PAGE}/changes`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, changes/route.ts:44' },
  { route: '/api/pages/[id]/history/repair', mod: 'historyRepair', method: 'POST', path: `pages/${PAGE}/history/repair`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, history/repair/route.ts:21' },
  { route: '/api/pages/[id]/history/retention', mod: 'historyRetention', method: 'GET', path: `pages/${PAGE}/history/retention`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, history/retention/route.ts:30' },
  { route: '/api/pages/[id]/history/[version]/export', mod: 'historyExport', method: 'GET', path: `pages/${PAGE}/history/1/export`, params: { id: PAGE, version: '1' }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, history/[version]/export/route.ts:24' },
  { route: '/api/pages/[id]/history/company', mod: 'historyCompany', method: 'GET', path: `pages/${PAGE}/history/company`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, history/company/route.ts:24' },
  { route: '/api/pages/[id]/preview', mod: 'preview', method: 'GET', path: `pages/${PAGE}/preview`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, preview/route.ts:38' },
  { route: '/api/pages/[id]/related', mod: 'related', method: 'GET', path: `pages/${PAGE}/related`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, related/route.ts:23' },
  { route: '/api/pages/[id]/related/hidden', mod: 'relatedHidden', method: 'GET', path: `pages/${PAGE}/related/hidden`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, related/hidden/route.ts:31' },
  { route: '/api/pages/[id]/relations', mod: 'relations', method: 'POST', path: `pages/${PAGE}/relations`, params: { id: PAGE }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, relations/route.ts:34' },
  { route: '/api/pages/bulk', mod: 'bulk', method: 'POST', path: 'pages/bulk', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, bulk/route.ts:65' },
  { route: '/api/pages/graph/export', mod: 'graphExport', method: 'GET', path: 'pages/graph/export', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, graph/export/route.ts:33' },
  { route: '/api/pages/human-id', mod: 'humanId', method: 'GET', path: 'pages/human-id', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, human-id/route.ts:44' },
  { route: '/api/pages/trash', mod: 'trash', method: 'GET', path: 'pages/trash', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, trash/route.ts:49' },
  { route: '/api/pages/new-settings', mod: 'newSettings', method: 'GET', path: 'pages/new-settings', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, new-settings/route.ts:29' },
  { route: '/api/pages/dead-ends', mod: 'deadEnds', method: 'GET', path: 'pages/dead-ends', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, dead-ends/route.ts:40' },
]

describe('a member naming a workspace they hold no seat in (#5172)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 ${c.code}`, async () => {
      const { other, token } = twoWorkspaces()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(
        memberReq(token, `${c.path}?workspaceId=${other}`, c.method),
        { params: Promise.resolve(c.params ?? {}) },
      )

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe(c.code)
    })
  }
})

describe('the same routes admit a member who does hold the seat', () => {
  it('/api/pages/dead-ends answers 200 for a member seated in the workspace it names', async () => {
    const { home, token } = twoWorkspaces()
    const res = await H.deadEnds!.GET!(memberReq(token, `pages/dead-ends?workspaceId=${home}`))
    expect(res.status).toBe(200)
  })
})
