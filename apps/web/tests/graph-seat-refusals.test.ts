/**
 * The seat refusal across the graph directory (#5172).
 *
 * Batch 4 of the refusal sweep. Every handler here resolves its workspace through `pageScope`
 * (`apps/web/src/server/handlers/pages/route.ts:91`), which calls `requireWorkspaceMember`
 * (`apps/web/src/lib/auth.ts:268`) and throws 403 `wrong_workspace` at `:276-277` when the caller
 * neither owns nor belongs to the named workspace. Unlike the databases directory, these routes do
 * pass `allowMember: true`, so a member session gets past the member arm and the seat check is the
 * thing that decides - which is the case this issue exists to assert.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/graph-seat-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-graph-seat-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-graph-seat-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    preset: (await import('@/server/handlers/graph/presets/[id]/route')) as unknown as RouteModule,
    presetScope: (await import('@/server/handlers/graph/presets/[id]/scope/route')) as unknown as RouteModule,
    presetCopy: (await import('@/server/handlers/graph/presets/[id]/copy/route')) as unknown as RouteModule,
    presetDefault: (await import('@/server/handlers/graph/presets/[id]/default/route')) as unknown as RouteModule,
    historyClusters: (await import('@/server/handlers/graph/history/clusters/route')) as unknown as RouteModule,
    historyAt: (await import('@/server/handlers/graph/history/at/route')) as unknown as RouteModule,
  }
})

function twoWorkspaces() {
  const home = store.createPageWorkspace('Graph seat home').id
  const other = store.createPageWorkspace('Graph seat other').id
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

const PRESET = 'graph-preset-probe-1'

interface SeatCase {
  route: string
  mod: string
  method: string
  path: string
  params?: Record<string, string>
  guard: string
}

const CASES: SeatCase[] = [
  { route: '/api/graph/presets/[id]', mod: 'preset', method: 'PATCH', path: `graph/presets/${PRESET}`, params: { id: PRESET }, guard: 'requireWorkspaceMember through pageScope, presets/[id]/route.ts:39' },
  { route: '/api/graph/presets/[id]/scope', mod: 'presetScope', method: 'PATCH', path: `graph/presets/${PRESET}/scope`, params: { id: PRESET }, guard: 'requireWorkspaceMember through pageScope, presets/[id]/scope/route.ts:30' },
  { route: '/api/graph/presets/[id]/copy', mod: 'presetCopy', method: 'POST', path: `graph/presets/${PRESET}/copy`, params: { id: PRESET }, guard: 'requireWorkspaceMember through pageScope, presets/[id]/copy/route.ts:22' },
  { route: '/api/graph/presets/[id]/default', mod: 'presetDefault', method: 'POST', path: `graph/presets/${PRESET}/default`, params: { id: PRESET }, guard: 'requireWorkspaceMember through pageScope, presets/[id]/default/route.ts:25' },
  { route: '/api/graph/history/clusters', mod: 'historyClusters', method: 'GET', path: 'graph/history/clusters', guard: 'requireWorkspaceMember through pageScope, history/clusters/route.ts:37' },
  { route: '/api/graph/history/at', mod: 'historyAt', method: 'GET', path: 'graph/history/at', guard: 'requireWorkspaceMember through pageScope, history/at/route.ts:54' },
]

describe('a member naming a workspace they hold no seat in (#5172, graph)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 wrong_workspace`, async () => {
      const { other, token } = twoWorkspaces()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${other}`, c.method), {
        params: Promise.resolve(c.params ?? {}),
      })

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe('wrong_workspace')
    })
  }
})
