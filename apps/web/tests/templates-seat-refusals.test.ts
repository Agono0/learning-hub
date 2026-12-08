/**
 * The seat refusal across the templates directory (#5172).
 *
 * Batch 7 of the refusal sweep: four routes, two shapes.
 *
 * - `pack/export` (`:32`) and `pack/import` (`:86`) resolve through `pageScope`
 *   (`apps/web/src/server/handlers/pages/route.ts:91`), so `requireWorkspaceMember`
 *   (`apps/web/src/lib/auth.ts:268`) decides and refuses 403 `wrong_workspace` at `:276-277`.
 * - `releases` (`:36`) and `drafts` (`:34`) call `requirePrincipal(req, { capability })` without
 *   `allowMember`, so a member session is refused 403 `not_owner` at the member arm
 *   (`lib/auth.ts:163`) and the seat check is unreachable on those two.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/templates-seat-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-templates-seat-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-templates-seat-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    releases: (await import('@/server/handlers/templates/releases/route')) as unknown as RouteModule,
    packExport: (await import('@/server/handlers/templates/pack/export/route')) as unknown as RouteModule,
    packImport: (await import('@/server/handlers/templates/pack/import/route')) as unknown as RouteModule,
    drafts: (await import('@/server/handlers/templates/drafts/route')) as unknown as RouteModule,
  }
})

function twoWorkspaces() {
  const home = store.createPageWorkspace('Templates seat home').id
  const other = store.createPageWorkspace('Templates seat other').id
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
  { route: '/api/templates/releases', mod: 'releases', method: 'GET', path: 'templates/releases', code: 'not_owner', guard: 'requirePrincipal without allowMember, releases/route.ts:36' },
  { route: '/api/templates/pack/export', mod: 'packExport', method: 'GET', path: 'templates/pack/export', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, pack/export/route.ts:32' },
  { route: '/api/templates/pack/import', mod: 'packImport', method: 'POST', path: 'templates/pack/import', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, pack/import/route.ts:86' },
  { route: '/api/templates/drafts', mod: 'drafts', method: 'GET', path: 'templates/drafts', code: 'not_owner', guard: 'requirePrincipal without allowMember, drafts/route.ts:34' },
]

describe('a member naming a workspace they hold no seat in (#5172, templates)', () => {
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
