/**
 * What a member session receives from the vault directory (#5172).
 *
 * Batch 5 of the refusal sweep, and the directory splits three ways, which is why each case names
 * its own guard and code:
 *
 * - the routes that resolve through `pageScope` (`apps/web/src/server/handlers/pages/route.ts:91`)
 *   admit members and refuse a wrong-workspace caller with 403 `wrong_workspace`
 *   (`apps/web/src/lib/auth.ts:276-277`): `runs`, `runs/[id]`, `files` GET, `files/[id]`,
 *   `canvases/[id]/export`;
 * - `import` and `files` POST call a bare `requirePrincipal(req)` before `pageScope`, so a member is
 *   refused 403 `not_owner` at the member arm (`lib/auth.ts:163`) and the seat check is unreachable
 *   on those two;
 * - `metadata-policy` is actor-scoped (`access.scope: 'actor'`, `vault.read`, no workspace in the
 *   request), so the seat refusal is not constructible there and it has no case here. It is named
 *   rather than silently dropped.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/vault-seat-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-vault-seat-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-vault-seat-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    runs: (await import('@/server/handlers/vault/runs/route')) as unknown as RouteModule,
    run: (await import('@/server/handlers/vault/runs/[id]/route')) as unknown as RouteModule,
    importVault: (await import('@/server/handlers/vault/import/route')) as unknown as RouteModule,
    files: (await import('@/server/handlers/vault/files/route')) as unknown as RouteModule,
    file: (await import('@/server/handlers/vault/files/[id]/route')) as unknown as RouteModule,
    canvasExport: (await import('@/server/handlers/vault/canvases/[id]/export/route')) as unknown as RouteModule,
  }
})

function twoWorkspaces() {
  const home = store.createPageWorkspace('Vault seat home').id
  const other = store.createPageWorkspace('Vault seat other').id
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token
  return { home, other, token }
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

const ROW = 'vault-row-probe-1'

interface SeatCase {
  route: string
  mod: string
  method: string
  path: string
  params?: Record<string, string>
  code: string
  guard: string
}

const CASES: SeatCase[] = [
  { route: '/api/vault/runs', mod: 'runs', method: 'GET', path: 'vault/runs', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, runs/route.ts:13' },
  { route: '/api/vault/runs/[id]', mod: 'run', method: 'DELETE', path: `vault/runs/${ROW}`, params: { id: ROW }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, runs/[id]/route.ts:22' },
  { route: '/api/vault/files', mod: 'files', method: 'GET', path: 'vault/files', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, files/route.ts:31' },
  { route: '/api/vault/files/[id]', mod: 'file', method: 'GET', path: `vault/files/${ROW}`, params: { id: ROW }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, files/[id]/route.ts:29' },
  { route: '/api/vault/canvases/[id]/export', mod: 'canvasExport', method: 'GET', path: `vault/canvases/${ROW}/export`, params: { id: ROW }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, canvases/[id]/export/route.ts:17' },
  { route: '/api/vault/import', mod: 'importVault', method: 'POST', path: 'vault/import', code: 'not_owner', guard: 'requirePrincipal without allowMember, import/route.ts:93, before pageScope at :95' },
  { route: '/api/vault/files (POST)', mod: 'files', method: 'POST', path: 'vault/files', code: 'not_owner', guard: 'requirePrincipal without allowMember, files/route.ts:41, before pageScope at :49' },
]

describe('a member naming a workspace they hold no seat in (#5172, vault)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 ${c.code}`, async () => {
      const { other, token } = twoWorkspaces()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${other}`, c.method), {
        params: Promise.resolve(c.params ?? {}),
      })

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe(c.code)
    })
  }
})
