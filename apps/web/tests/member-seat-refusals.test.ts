/**
 * LH-AUTH: the codes a member session actually receives, driven rather than read (#5172).
 *
 * #5172's four-case list assumed a caller with no seat is refused with 403 `wrong_workspace`. The
 * resolver says otherwise: a session principal carries its own workspace (`row.workspaceId`), so
 * the workspace arm in `requirePrincipal` compares two equal values and never fires for a member
 * calling their own workspace. What they get instead depends on the route:
 *
 * - a route that does not pass `allowMember` refuses any non-owner session at the member arm, 403
 *   `not_owner`;
 * - `wrong_workspace` is reserved for a principal whose workspace DIFFERS from the route's, which is
 *   what a member of one workspace calling another workspace's route does.
 *
 * And a third thing the list never stated: **a session cannot exist without a seat.**
 * `issueMemberSession` refuses to mint one for a principal with no active seat, and removing the seat
 * revokes the sessions it justified. So "a verified principal with no seat" has no reachable form for
 * a session - it is not refused with a different code, it cannot be constructed - and what a caller
 * sees after their seat is taken away is the revoked session, 401 `session_revoked`.
 *
 * These three assertions are the observed form of that: each names the code the tree produces.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  issueMemberSession,
  removePageWorkspaceMember,
} from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-member-seat-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-seat-refusal-1'
const NO_SEAT = 'actor-seat-refusal-2'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  bookmarks: typeof import('@/server/handlers/bookmarks/route')
  scenes: typeof import('@/server/handlers/scenes/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    bookmarks: await import('@/server/handlers/bookmarks/route'),
    scenes: await import('@/server/handlers/scenes/route'),
  }
})

const ownerReq = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const memberReq = (token: string, path: string, method = 'GET') =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    },
  })

async function createWorkspace(name: string): Promise<string> {
  const res = await H.workspaces.POST(ownerReq('workspaces', 'POST', { action: 'create', name }))
  const body = (await res.json()) as { workspace: { id: string } }
  return body.workspace.id
}

const codeOf = async (res: Response): Promise<unknown> =>
  ((await res.json()) as { code?: unknown }).code

it('a member of one workspace calling another workspace route is refused wrong_workspace', async () => {
  const home = await createWorkspace('Seat refusals home')
  const other = await createWorkspace('Seat refusals other')
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token

  const res = await H.bookmarks.GET(memberReq(token, `bookmarks?workspaceId=${other}`))
  expect(res.status).toBe(403)
  expect(await codeOf(res)).toBe('wrong_workspace')
})

it('a member on a route that does not admit members is refused not_owner', async () => {
  const home = await createWorkspace('Seat refusals closed route')
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token

  const res = await H.scenes.GET(memberReq(token, 'scenes'))
  expect(res.status).toBe(403)
  expect(await codeOf(res)).toBe('not_owner')
})

it('a seatless principal cannot be given a session at all', async () => {
  const home = await createWorkspace('Seat refusals no seat')
  // The state #5172 assumed - a verified principal with no seat in the workspace - has no session
  // form: minting one is refused outright rather than producing a principal that a route then has
  // to refuse.
  expect(() => issueMemberSession({ workspaceId: home, principalId: NO_SEAT })).toThrow(
    /No active seat/,
  )
})

it('a member whose seat is removed is refused as a revoked session, not as a missing capability', async () => {
  const home = await createWorkspace('Seat refusals revoked')
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token
  removePageWorkspaceMember({ workspaceId: home, principalId: MEMBER })

  const res = await H.bookmarks.GET(memberReq(token, `bookmarks?workspaceId=${home}`))
  expect(res.status).toBe(401)
  expect(await codeOf(res)).toBe('session_revoked')
})
