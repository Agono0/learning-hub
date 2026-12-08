/**
 * The five routes whose only member-facing refusal is the member arm (#5172).
 *
 * Batch 9 of the refusal sweep, and the last group that could be read out of the list. Each of these
 * calls `requirePrincipal(req, { capability })` without `allowMember` and then uses
 * `principal.workspaceId` as the workspace - through `requireCardInWorkspace`, `requireDeckInWorkspace`
 * or `writeScope(principal)` - so no request ever names a workspace and there is no seat check to
 * reach. What a member session gets is 403 `not_owner` at the member arm (`apps/web/src/lib/auth.ts:163`).
 *
 * That is the assertion here: these routes admit no member. It is the same shape the databases
 * directory turned up, and it is worth pinning, because a route that starts admitting members (or
 * stops refusing at all) would otherwise change behaviour with no test noticing.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/member-arm-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-member-arm-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-member-arm-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    tmrCues: (await import('@/server/handlers/audio/tmr/cues/route')) as unknown as RouteModule,
    examPrepAccept: (await import('@/server/handlers/exam-prep/accept/route')) as unknown as RouteModule,
    games: (await import('@/server/handlers/games/route')) as unknown as RouteModule,
    importUndo: (await import('@/server/handlers/import/undo/route')) as unknown as RouteModule,
    attemptImage: (await import('@/server/handlers/review/attempt-image/route')) as unknown as RouteModule,
  }
})

function seatedMember() {
  const home = store.createPageWorkspace('Member arm home').id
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

interface MemberCase {
  route: string
  mod: string
  method: string
  path: string
  guard: string
}

const CASES: MemberCase[] = [
  { route: '/api/audio/tmr/cues', mod: 'tmrCues', method: 'GET', path: 'audio/tmr/cues', guard: 'requirePrincipal without allowMember, audio/tmr/cues/route.ts:60 and :66' },
  { route: '/api/exam-prep/accept', mod: 'examPrepAccept', method: 'POST', path: 'exam-prep/accept', guard: 'requirePrincipal without allowMember, exam-prep/accept/route.ts:51' },
  { route: '/api/games', mod: 'games', method: 'GET', path: 'games', guard: 'requirePrincipal without allowMember, games/route.ts:29 and :70' },
  { route: '/api/import/undo', mod: 'importUndo', method: 'GET', path: 'import/undo', guard: 'requirePrincipal without allowMember, import/undo/route.ts:37 and :46' },
  // `/api/review/attempt-image` was on this list and is not any more: it admits a member seat, and
  // `card_attempt_images` carries `actor_id` so one seat's handwriting never answers another's read
  // (#6794). A route leaves this list only when its guard changes, which is what happened.
]

describe('a member session on a route that admits no member (#5172)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 not_owner`, async () => {
      const { home, token } = seatedMember()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      // The member names the workspace they hold a seat in, so the refusal cannot be a workspace
      // mismatch: it is the member arm, which is the only gate these routes have for a member.
      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${home}`, c.method))

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe('not_owner')
    })
  }
})
