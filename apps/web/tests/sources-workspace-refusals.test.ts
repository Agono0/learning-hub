/**
 * The member-arm refusal on the `sourcesWorkspace` routes (#5172).
 *
 * Batch 10 of the refusal sweep. Ten routes resolve their workspace with
 * `sourcesWorkspace(principal)` (`apps/web/src/server/handlers/reading/_workspace.ts:17`), whose
 * body is: return `principal.workspaceId` if it has one, `LOCAL_WORKSPACE_ID` for the owner, and
 * otherwise throw 403 `wrong_workspace` at `:20`.
 *
 * For a **member session that 403 is unreachable**: a session principal always carries its own
 * workspace (`packages/core/src/auth/principal.ts:203`), so `sourcesWorkspace` returns it and never
 * reaches the throw. What a member actually meets on these routes is the member arm: every one of
 * them calls `requirePrincipal(req, { capability })` without `allowMember` first, so the refusal is
 * 403 `not_owner` at `apps/web/src/lib/auth.ts:163`.
 *
 * That is the assertion here, and each case names both lines - the arm that refuses and the helper
 * whose own refusal cannot fire for a member. Same shape as the databases directory and the
 * member-arm batch: a guard that exists but that a member can never reach.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/sources-workspace-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-sources-workspace-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-sources-workspace-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    aiTransport: (await import('@/server/handlers/ai/transport/route')) as unknown as RouteModule,
    curriculum: (await import('@/server/handlers/curriculum/route')) as unknown as RouteModule,
    curriculumSlug: (await import('@/server/handlers/curriculum/courses/[id]/slug/route')) as unknown as RouteModule,
    exportRoute: (await import('@/server/handlers/export/route')) as unknown as RouteModule,
    highlights: (await import('@/server/handlers/highlights/route')) as unknown as RouteModule,
    highlightsBulk: (await import('@/server/handlers/highlights/bulk/route')) as unknown as RouteModule,
    highlightsExport: (await import('@/server/handlers/highlights/export/route')) as unknown as RouteModule,
    highlightsCards: (await import('@/server/handlers/highlights/cards/route')) as unknown as RouteModule,
    highlightsSearch: (await import('@/server/handlers/highlights/search/route')) as unknown as RouteModule,
    readingIngest: (await import('@/server/handlers/reading/ingest/route')) as unknown as RouteModule,
    readingInbox: (await import('@/server/handlers/reading/inbox/route')) as unknown as RouteModule,
  }
})

function seatedMember() {
  const home = store.createPageWorkspace('Sources workspace home').id
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token
  return { home, token }
}

const memberReq = (token: string, path: string, method: string) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    },
    body: method === 'GET' ? undefined : '{}',
  })

const codeOf = async (res: Response): Promise<unknown> =>
  ((await res.json()) as { code?: unknown }).code

const COURSE = 'course-probe-1'

interface MemberCase {
  route: string
  mod: string
  method: string
  path: string
  params?: Record<string, string>
  guard: string
}

const CASES: MemberCase[] = [
  { route: '/api/ai/transport', mod: 'aiTransport', method: 'GET', path: 'ai/transport', guard: 'requirePrincipal without allowMember, ai/transport/route.ts:172, wrapping sourcesWorkspace' },
  { route: '/api/curriculum', mod: 'curriculum', method: 'GET', path: 'curriculum', guard: 'requirePrincipal without allowMember, curriculum/route.ts:83' },
  { route: '/api/curriculum/courses/[id]/slug', mod: 'curriculumSlug', method: 'PATCH', path: `curriculum/courses/${COURSE}/slug`, params: { id: COURSE }, guard: 'requirePrincipal without allowMember, curriculum/courses/[id]/slug/route.ts:41' },
  { route: '/api/export', mod: 'exportRoute', method: 'GET', path: 'export', guard: 'requirePrincipal without allowMember, export/route.ts:36' },
  { route: '/api/highlights', mod: 'highlights', method: 'GET', path: 'highlights', guard: 'requirePrincipal without allowMember, highlights/route.ts:16' },
  { route: '/api/highlights/bulk', mod: 'highlightsBulk', method: 'POST', path: 'highlights/bulk', guard: 'requirePrincipal without allowMember, highlights/bulk/route.ts:44' },
  { route: '/api/highlights/export', mod: 'highlightsExport', method: 'GET', path: 'highlights/export', guard: 'requirePrincipal without allowMember, highlights/export/route.ts:18' },
  { route: '/api/highlights/cards', mod: 'highlightsCards', method: 'POST', path: 'highlights/cards', guard: 'requirePrincipal without allowMember, highlights/cards/route.ts:43' },
  { route: '/api/highlights/search', mod: 'highlightsSearch', method: 'GET', path: 'highlights/search', guard: 'requirePrincipal without allowMember, highlights/search/route.ts:22' },
  { route: '/api/reading/ingest', mod: 'readingIngest', method: 'POST', path: 'reading/ingest', guard: 'requirePrincipal without allowMember, reading/ingest/route.ts:117, wrapping sourcesWorkspace' },
  { route: '/api/reading/inbox', mod: 'readingInbox', method: 'GET', path: 'reading/inbox', guard: 'requirePrincipal without allowMember, reading/inbox/route.ts:45' },
]

describe('a member session on a sourcesWorkspace route (#5172)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 not_owner`, async () => {
      const { home, token } = seatedMember()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      // The member names their own workspace, so the refusal cannot be read as a mismatch, and the
      // 403 wrong_workspace inside sourcesWorkspace is what stays unreachable.
      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${home}`, c.method), {
        params: Promise.resolve(c.params ?? {}),
      })

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe('not_owner')
    })
  }
})
