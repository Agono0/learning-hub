/**
 * The seat refusal across the links directory (#5172).
 *
 * Batch 6 of the refusal sweep: three routes, two shapes.
 *
 * - `ambiguous/resolve` (`:30`) and `backlinks` (`:19`) pass `allowMember: true` and resolve through
 *   `pageScope` (`apps/web/src/server/handlers/pages/route.ts:91`), so `requireWorkspaceMember`
 *   (`apps/web/src/lib/auth.ts:268`) decides and refuses 403 `wrong_workspace` at `:276-277`.
 * - `counts` calls a bare `requirePrincipal(req)` at `:19` before `pageScope`, so a member is refused
 *   403 `not_owner` at the member arm (`lib/auth.ts:163`) and the seat check is unreachable there.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/links-seat-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-links-seat-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-links-seat-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    ambiguous: (await import('@/server/handlers/links/ambiguous/resolve/route')) as unknown as RouteModule,
    backlinks: (await import('@/server/handlers/links/backlinks/route')) as unknown as RouteModule,
    counts: (await import('@/server/handlers/links/counts/route')) as unknown as RouteModule,
  }
})

function twoWorkspaces() {
  const home = store.createPageWorkspace('Links seat home').id
  const other = store.createPageWorkspace('Links seat other').id
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token
  return { other, token }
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

interface SeatCase {
  route: string
  mod: string
  method: string
  path: string
  code: string
  guard: string
}

const CASES: SeatCase[] = [
  { route: '/api/links/ambiguous/resolve', mod: 'ambiguous', method: 'POST', path: 'links/ambiguous/resolve', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, ambiguous/resolve/route.ts:31' },
  { route: '/api/links/backlinks', mod: 'backlinks', method: 'GET', path: 'links/backlinks', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, backlinks/route.ts:20' },
  { route: '/api/links/counts', mod: 'counts', method: 'GET', path: 'links/counts', code: 'not_owner', guard: 'requirePrincipal without allowMember, counts/route.ts:19, before pageScope at :20' },
]

describe('a member naming a workspace they hold no seat in (#5172, links)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 ${c.code}`, async () => {
      const { other, token } = twoWorkspaces()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${other}`, c.method))

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe(c.code)
    })
  }
})
