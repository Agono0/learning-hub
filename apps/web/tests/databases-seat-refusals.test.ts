/**
 * What a member session actually receives from every route in the databases directory (#5172, #7567).
 *
 * Batch 2 of the refusal sweep. Until #7567 the answer here was 403 `not_owner` on all sixteen
 * routes: `databaseScope` (`apps/web/src/server/handlers/databases/route.ts`) called
 * `requirePrincipal(req, { capability })` without `allowMember`, so the member arm refused every
 * member session before the workspace id was parsed and `requireWorkspaceMember` never ran for one.
 *
 * The ruling on #7567 is the other way round, and this file now holds the three answers it asks for:
 *
 *  - a member naming their own workspace reaches the handler on a read (`row.read`), whatever the
 *    handler then answers for a database that does not exist - the point is that the guard let it
 *    through, so the assertion is that the answer is not a 403,
 *  - a member naming a workspace they hold no seat in is refused 403 `wrong_workspace` by
 *    `requireWorkspaceMember`, which is the check that could not fire before,
 *  - a member whose seat lacks the capability the route asks for is refused 403
 *    `capability_missing` at the capability check - `row.write` on everything that changes a table,
 *    `content.export` on the export, `audit.read` on the export audit.
 *
 * `row.read` itself is a grant this fix makes (`BUILTIN_ROLE_CAPABILITIES` in
 * `packages/core/src/workspace/capabilities.ts`): the reading roles hold it the way they hold
 * `content.read` and `reading.read`, and `row.write` stays with the roles that may change content.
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

/** What the route asks for, and therefore what a member seat gets. */
type Outcome = 'reaches-handler' | 'capability-missing'

interface SeatCase {
  route: string
  mod: string
  method: string
  path: string
  /** The capability the route checks, and where the check lives. */
  asks: string
  outcome: Outcome
}

const CASES: SeatCase[] = [
  // Reads: `row.read`, which the reading roles now hold.
  { route: '/api/databases/[id]/lock', mod: 'lock', method: 'GET', path: `databases/${DB}/lock`, asks: 'row.read (databaseScope)', outcome: 'reaches-handler' },
  { route: '/api/databases/[id]/bulk', mod: 'bulk', method: 'GET', path: `databases/${DB}/bulk`, asks: 'row.read (databaseScope)', outcome: 'reaches-handler' },
  { route: '/api/databases/[id]/import/rollback', mod: 'importRollback', method: 'GET', path: `databases/${DB}/import/rollback`, asks: 'row.read (databaseScope)', outcome: 'reaches-handler' },
  { route: '/api/databases/[id]/import/mappings', mod: 'importMappings', method: 'GET', path: `databases/${DB}/import/mappings`, asks: 'row.read (databaseScope)', outcome: 'reaches-handler' },
  { route: '/api/databases/[id]/relations', mod: 'relations', method: 'GET', path: `databases/${DB}/relations`, asks: 'row.read (databaseScope)', outcome: 'reaches-handler' },
  { route: '/api/databases/[id]/timeline', mod: 'timeline', method: 'POST', path: `databases/${DB}/timeline`, asks: 'row.read (databaseScope override)', outcome: 'reaches-handler' },
  { route: '/api/databases/[id]/chart', mod: 'chart', method: 'POST', path: `databases/${DB}/chart`, asks: 'row.read (databaseScope override)', outcome: 'reaches-handler' },
  // Writes: `row.write`, which no reading role holds.
  { route: '/api/databases/[id]/calendar', mod: 'calendar', method: 'POST', path: `databases/${DB}/calendar`, asks: 'row.write (databaseScope)', outcome: 'capability-missing' },
  { route: '/api/databases/[id]/properties/convert', mod: 'convert', method: 'POST', path: `databases/${DB}/properties/convert`, asks: 'row.write (databaseScope)', outcome: 'capability-missing' },
  { route: '/api/databases/[id]/merge', mod: 'merge', method: 'POST', path: `databases/${DB}/merge`, asks: 'row.write (databaseScope)', outcome: 'capability-missing' },
  { route: '/api/databases/[id]/import', mod: 'importDb', method: 'POST', path: `databases/${DB}/import`, asks: 'row.write (databaseScope)', outcome: 'capability-missing' },
  { route: '/api/databases/[id]/import/markdown', mod: 'importMarkdown', method: 'POST', path: `databases/${DB}/import/markdown`, asks: 'row.write (databaseScope)', outcome: 'capability-missing' },
  { route: '/api/databases/[id]/cells', mod: 'cells', method: 'POST', path: `databases/${DB}/cells`, asks: 'row.write (databaseScope)', outcome: 'capability-missing' },
  { route: '/api/databases/import', mod: 'importTop', method: 'POST', path: 'databases/import', asks: 'row.write (databaseScope)', outcome: 'capability-missing' },
  // Reads that ask for a capability of their own.
  { route: '/api/databases/[id]/export', mod: 'export', method: 'GET', path: `databases/${DB}/export`, asks: 'content.export (export/route.ts:30)', outcome: 'capability-missing' },
  { route: '/api/databases/[id]/export-audit', mod: 'exportAudit', method: 'GET', path: `databases/${DB}/export-audit`, asks: 'audit.read (databaseScope override)', outcome: 'capability-missing' },
]

describe('a member session on the databases routes (#5172, #7567)', () => {
  for (const c of CASES) {
    it(`${c.route} ${c.outcome === 'reaches-handler' ? 'reaches the handler' : 'is refused at the capability check'} (${c.asks})`, async () => {
      const { home, token } = seatedMember()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${home}`, c.method), {
        params: Promise.resolve({ id: DB }),
      })

      if (c.outcome === 'reaches-handler') {
        // The database does not exist in this workspace, so the handler answers 404 or an empty
        // list. Either is the handler's own answer; the assertion is that the guard admitted the
        // member instead of refusing at the member arm.
        expect(res.status, `${c.route} still refuses a member: ${await res.clone().text()}`).not.toBe(403)
        expect(await codeOf(res)).not.toBe('not_owner')
      } else {
        expect(res.status).toBe(403)
        expect(await codeOf(res)).toBe('capability_missing')
      }
    })
  }

  it('refuses a member who names a workspace they hold no seat in, by the seat check', async () => {
    const { token } = seatedMember()
    const other = store.createPageWorkspace('Databases seat elsewhere').id
    const handler = H.relations!.GET
    const res = await handler(memberReq(token, `databases/${DB}/relations?workspaceId=${other}`, 'GET'), {
      params: Promise.resolve({ id: DB }),
    })
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
  })
})
