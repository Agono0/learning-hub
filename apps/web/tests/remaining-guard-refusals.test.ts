/**
 * The last five routes of the #5172 sweep: the two `requireWorkspaceMember` routes and the
 * `examScope`/`writeScope` pair.
 *
 * Four of them are the member arm again. `online/rooms` POST (`:92`), `curriculum/exam` GET (`:68`,
 * and `examScope` at `:35`), `curriculum/graph/remedial` GET (`:66`) and POST (`:35`) call
 * `requirePrincipal(req, { capability })` without `allowMember`, so a member session is refused
 * 403 `not_owner` at `apps/web/src/lib/auth.ts:163` before any scope helper runs.
 *
 * `workspace/region` GET is the one real seat check in this batch, and it has two refusals:
 * `requireWorkspaceMember(principal, workspaceId)` (`auth.ts:268`) answers 403 `wrong_workspace` for
 * a member naming a workspace they hold no seat in, and the role gate right after it answers 403
 * `admin_required` for a member who does hold a seat but not an admin one - the fix for #6115,
 * where the seat alone admitted a member to settings they may not read. Both are asserted.
 *
 * `online/rooms` GET is deliberately not here: it admits a member and then calls
 * `requireWorkspaceMember(principal, principal.workspaceId ?? '')`, comparing the member against the
 * workspace they already carry, so the check cannot fail for a session. A member is admitted and
 * reads their own workspace's rooms; that is the intended behaviour, and a refusal test would be
 * asserting the opposite of the comment at `:45`.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/remaining-guard-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-remaining-guard-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-remaining-guard-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    onlineRooms: (await import('@/server/handlers/online/rooms/route')) as unknown as RouteModule,
    workspaceRegion: (await import('@/server/handlers/workspace/region/route')) as unknown as RouteModule,
    exam: (await import('@/server/handlers/curriculum/exam/route')) as unknown as RouteModule,
    remedial: (await import('@/server/handlers/curriculum/graph/remedial/route')) as unknown as RouteModule,
  }
})

function seatedMember(role: 'editor' | 'admin' = 'editor') {
  const home = store.createPageWorkspace('Remaining guard home').id
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role })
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

describe('the member arm on the remaining routes (#5172)', () => {
  const cases: Array<{ route: string; mod: string; method: string; path: string; params?: Record<string, string> }> = [
    { route: '/api/online/rooms', mod: 'onlineRooms', method: 'POST', path: 'online/rooms' },
    { route: '/api/curriculum/exam', mod: 'exam', method: 'GET', path: 'curriculum/exam' },
    { route: '/api/curriculum/graph/remedial', mod: 'remedial', method: 'GET', path: 'curriculum/graph/remedial?conceptId=c1' },
    { route: '/api/curriculum/graph/remedial', mod: 'remedial', method: 'POST', path: 'curriculum/graph/remedial' },
  ]

  for (const c of cases) {
    it(`${c.method} ${c.route} answers 403 not_owner`, async () => {
      const { home, token } = seatedMember()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(memberReq(token, `${c.path}${c.path.includes('?') ? '&' : '?'}workspaceId=${home}`, c.method), {
        params: Promise.resolve(c.params ?? {}),
      })

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe('not_owner')
    })
  }
})

describe('the seat check on workspace/region (#5172)', () => {
  it('refuses a member naming a workspace they hold no seat in', async () => {
    const { token } = seatedMember()
    const other = store.createPageWorkspace('Someone else region workspace').id

    const res = await H.workspaceRegion!.GET!(memberReq(token, `workspace/region?workspaceId=${other}`, 'GET'))

    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
  })

  it('refuses a seated member who is not an admin', async () => {
    const { home, token } = seatedMember('editor')

    const res = await H.workspaceRegion!.GET!(memberReq(token, `workspace/region?workspaceId=${home}`, 'GET'))

    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('admin_required')
  })
})
