/**
 * What a member session actually receives from every route in the databases directory (#5172).
 *
 * Batch 2 of the refusal sweep, and the answer here is different from the pages directory. Every
 * handler under `handlers/databases` resolves its workspace through `databaseScope`
 * (`apps/web/src/server/handlers/databases/route.ts:134`), which calls
 * `requirePrincipal(req, { capability })` - **without `allowMember`** - at `:135`, before it looks
 * at the workspace id or calls `requireWorkspaceMember` at `:138`. The member arm in
 * `requirePrincipal` (`apps/web/src/lib/auth.ts:163`) therefore refuses a member session with 403
 * `not_owner`, and the seat check is unreachable for them.
 *
 * That is the finding this directory contributes to #5172, and the reason the assertion below is
 * `not_owner` rather than `wrong_workspace`: a route that admits no member cannot produce the seat
 * refusal, which the issue says is a finding rather than a reason to skip the case. Each case names
 * the line that refuses, so a route that starts admitting members (or stops refusing at all) fails
 * here instead of going quiet.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/databases-seat-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-databases-seat-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-databases-seat-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    lock: (await import('@/server/handlers/databases/[id]/lock/route')) as unknown as RouteModule,
    bulk: (await import('@/server/handlers/databases/[id]/bulk/route')) as unknown as RouteModule,
    calendar: (await import('@/server/handlers/databases/[id]/calendar/route')) as unknown as RouteModule,
    convert: (await import('@/server/handlers/databases/[id]/properties/convert/route')) as unknown as RouteModule,
    export: (await import('@/server/handlers/databases/[id]/export/route')) as unknown as RouteModule,
    merge: (await import('@/server/handlers/databases/[id]/merge/route')) as unknown as RouteModule,
    importDb: (await import('@/server/handlers/databases/[id]/import/route')) as unknown as RouteModule,
    importMarkdown: (await import('@/server/handlers/databases/[id]/import/markdown/route')) as unknown as RouteModule,
    importRollback: (await import('@/server/handlers/databases/[id]/import/rollback/route')) as unknown as RouteModule,
    importMappings: (await import('@/server/handlers/databases/[id]/import/mappings/route')) as unknown as RouteModule,
    timeline: (await import('@/server/handlers/databases/[id]/timeline/route')) as unknown as RouteModule,
    cells: (await import('@/server/handlers/databases/[id]/cells/route')) as unknown as RouteModule,
    relations: (await import('@/server/handlers/databases/[id]/relations/route')) as unknown as RouteModule,
    exportAudit: (await import('@/server/handlers/databases/[id]/export-audit/route')) as unknown as RouteModule,
    chart: (await import('@/server/handlers/databases/[id]/chart/route')) as unknown as RouteModule,
    importTop: (await import('@/server/handlers/databases/import/route')) as unknown as RouteModule,
  }
})

/** A workspace the member holds a seat in, and the session that proves it. */
function seatedMember() {
  const home = store.createPageWorkspace('Databases seat home').id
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

const DB = 'database-seat-probe-1'

interface SeatCase {
  route: string
  mod: string
  method: string
  path: string
  /** Where the member is refused: the bare call, or `databaseScope` for the ones that use it. */
  guard: string
}

const CASES: SeatCase[] = [
  { route: '/api/databases/[id]/lock', mod: 'lock', method: 'GET', path: `databases/${DB}/lock`, guard: 'requirePrincipal, lock/route.ts:15' },
  { route: '/api/databases/[id]/bulk', mod: 'bulk', method: 'GET', path: `databases/${DB}/bulk`, guard: 'requirePrincipal inside databaseScope, bulk/route.ts:45' },
  { route: '/api/databases/[id]/calendar', mod: 'calendar', method: 'POST', path: `databases/${DB}/calendar`, guard: 'requirePrincipal, calendar/route.ts:29' },
  { route: '/api/databases/[id]/properties/convert', mod: 'convert', method: 'POST', path: `databases/${DB}/properties/convert`, guard: 'requirePrincipal, properties/convert/route.ts:40' },
  { route: '/api/databases/[id]/export', mod: 'export', method: 'GET', path: `databases/${DB}/export`, guard: 'requirePrincipal, export/route.ts:30' },
  { route: '/api/databases/[id]/merge', mod: 'merge', method: 'POST', path: `databases/${DB}/merge`, guard: 'requirePrincipal, merge/route.ts:24' },
  { route: '/api/databases/[id]/import', mod: 'importDb', method: 'POST', path: `databases/${DB}/import`, guard: 'requirePrincipal, import/route.ts:29' },
  { route: '/api/databases/[id]/import/markdown', mod: 'importMarkdown', method: 'POST', path: `databases/${DB}/import/markdown`, guard: 'requirePrincipal, import/markdown/route.ts:44' },
  { route: '/api/databases/[id]/import/rollback', mod: 'importRollback', method: 'GET', path: `databases/${DB}/import/rollback`, guard: 'requirePrincipal inside databaseScope, import/rollback/route.ts:25' },
  { route: '/api/databases/[id]/import/mappings', mod: 'importMappings', method: 'GET', path: `databases/${DB}/import/mappings`, guard: 'requirePrincipal inside databaseScope, import/mappings/route.ts:40' },
  { route: '/api/databases/[id]/timeline', mod: 'timeline', method: 'POST', path: `databases/${DB}/timeline`, guard: 'requirePrincipal, timeline/route.ts:32' },
  { route: '/api/databases/[id]/cells', mod: 'cells', method: 'POST', path: `databases/${DB}/cells`, guard: 'requirePrincipal, cells/route.ts:57' },
  { route: '/api/databases/[id]/relations', mod: 'relations', method: 'GET', path: `databases/${DB}/relations`, guard: 'requirePrincipal inside databaseScope, relations/route.ts:31' },
  { route: '/api/databases/[id]/export-audit', mod: 'exportAudit', method: 'GET', path: `databases/${DB}/export-audit`, guard: 'requirePrincipal inside databaseScope, export-audit/route.ts:20' },
  { route: '/api/databases/[id]/chart', mod: 'chart', method: 'POST', path: `databases/${DB}/chart`, guard: 'requirePrincipal, chart/route.ts:30' },
  { route: '/api/databases/import', mod: 'importTop', method: 'POST', path: 'databases/import', guard: 'requirePrincipal inside databaseScope, import/route.ts:31' },
]

describe('a member session on a route that admits no member (#5172, databases)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 not_owner`, async () => {
      const { home, token } = seatedMember()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      // The member names their own workspace: the refusal below is therefore the member arm, not a
      // workspace mismatch, which is what this directory's finding is.
      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${home}`, c.method), {
        params: Promise.resolve({ id: DB }),
      })

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe('not_owner')
    })
  }
})
