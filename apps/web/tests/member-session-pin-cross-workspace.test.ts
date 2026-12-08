/**
 * What a member session pinned to one workspace actually meets on four routes that name a
 * workspace in the query (#7547 follow-up).
 *
 * The premise this file was written to test does not hold, and the file records that instead of
 * asserting a refusal the routes never make. `requirePrincipal` compares a pin only against
 * `opts.workspaceId` (`apps/web/src/lib/auth.ts:181`), and none of these four routes passes one:
 * `collab/ops` (:79, :113), `collab/presence` (:119, :133, :159) and `collab/seed` (:71, :88) all
 * call `requirePrincipal(req, { allowMember: true })`, and `deletion-restore` (:56, :79) calls it
 * with a capability and no workspace id. On these four routes the pin has nothing to compare.
 *
 * What refuses a member naming another workspace is something else, and the order matters:
 *  - the three collab routes reach `pageScope` (`apps/web/src/server/handlers/pages/route.ts:91`),
 *    whose first act is `requireWorkspaceMember` (:106). A member with no seat in the named
 *    workspace is refused 403 `wrong_workspace` at `apps/web/src/lib/auth.ts:279`. That is the
 *    seat lookup, not the pin: a member session carrying no pin at all gets the same answer.
 *  - `deletion-restore` never reaches its own refusal. `requirePrincipal` is called without
 *    `allowMember`, so the member arm at `apps/web/src/lib/auth.ts:172` refuses 403 `not_owner`
 *    before `refusal('owner_only')` (:58, :81) is reached.
 *
 * None of this is coverage of the pin. A route that wants the pin to bite hands the workspace id
 * to `requirePrincipal`; these four do not, so a pinned member session and an unpinned one are
 * refused identically here.
 *
 * Nothing here was run. The command that would, from `apps/web`:
 * `npx vitest run tests/member-session-pin-cross-workspace.test.ts`
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, createPageWorkspace, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-pin-')), 'pin.db')

const MEMBER = 'actor-member-pin-1'
const PAGE_IN_B = 'page-in-b-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

let ops: { GET: Handler }
let presence: { GET: Handler }
let seed: { GET: Handler }
let restore: { GET: Handler }
let wsA: string
let wsB: string
let tokenA: string

const memberReq = (path: string) =>
  new Request(`http://localhost/api/${path}`, {
    headers: {
      cookie: `lh_session=${encodeURIComponent(tokenA)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    },
  })

const codeOf = async (res: Response) => ((await res.json()) as { code?: string }).code

beforeAll(async () => {
  ops = (await import('@/server/handlers/collab/ops/route')) as unknown as { GET: Handler }
  presence = (await import('@/server/handlers/collab/presence/route')) as unknown as { GET: Handler }
  seed = (await import('@/server/handlers/collab/seed/route')) as unknown as { GET: Handler }
  restore = (await import('@/server/handlers/deletion-restore/route')) as unknown as { GET: Handler }

  wsA = createPageWorkspace('Member home A').id
  wsB = createPageWorkspace('Other workspace B').id
  addPageWorkspaceMember({ workspaceId: wsA, principalId: MEMBER, role: 'editor' })
  tokenA = issueMemberSession({ workspaceId: wsA, principalId: MEMBER }).token
})

describe('a member seated in A, session pinned to A, naming B', () => {
  it('collab/ops GET: the seat lookup refuses, at auth.ts:279, not the pin at :181', async () => {
    const res = await ops.GET(memberReq(`collab/ops?workspaceId=${wsB}&pageId=${PAGE_IN_B}`))
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
  })

  it('collab/presence GET: the same refusal, through pageScope at pages/route.ts:106', async () => {
    const res = await presence.GET(memberReq(`collab/presence?workspaceId=${wsB}&pageId=${PAGE_IN_B}`))
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
  })

  it('collab/seed GET: the same refusal, and the page is never read', async () => {
    const res = await seed.GET(memberReq(`collab/seed?workspaceId=${wsB}&pageId=${PAGE_IN_B}`))
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
  })
})

describe('deletion-restore, which refuses a member before it looks at the workspace', () => {
  it('answers 403 not_owner from the member arm, not wrong_workspace and not owner_only', async () => {
    // requirePrincipal at :56 runs before the route's own `if (!principal.isOwner)` at :58, and it
    // is called without allowMember, so the member arm at auth.ts:172 is what a member meets.
    const res = await restore.GET(memberReq(`deletion-restore?workspaceId=${wsB}`))
    const body = (await res.json()) as { code?: string }
    expect(res.status).toBe(403)
    expect(body.code).toBe('not_owner')
    expect(body.code).not.toBe('wrong_workspace')
  })
})
