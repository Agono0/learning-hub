/**
 * The three routes that hand out invitations ask for `members.invite`, and no scope grants it.
 *
 * `packages/core/src/publicapi/scopes.ts` keeps the admin-only resources out of the scope catalog on
 * purpose: `member`, `key`, `export` and `role` are named in `ADMIN_ONLY_RESOURCES`, so no key can be
 * minted that carries `members.read` or `members.invite`. That makes every one of these routes
 * reachable only by the owner's session - and it also means the capability lines are invisible to
 * the repo-wide sweeps, which only ever see an anonymous 401 or the owner's `*`.
 *
 *   - `GET /api/admin/invite-mail` reads the delivery state of each open invitation (`members.read`);
 *   - `POST /api/admin/invite-mail` resends one invitation's mail, minting a new token (`members.invite`);
 *   - `POST /api/admin/members/import` classifies a CSV (`members.read`, then `members.invite`);
 *   - `POST /api/admin/members/import/commit` sends those invitations for real (`members.invite`).
 *
 * The refusals are asserted at the route, which is where the capability is consulted: the invite
 * write is refused before the invitation is looked up, so nothing is resent or minted.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-invite-')), 'test.db')

const pin = vi.hoisted(() => ({ workspaceId: 'ws-test' }))

// The specifier is the deep module, not the package index: `apps/web/src/lib/auth.ts` imports
// `principalLookup` from `@learning-hub/db/repos/owner-auth` since 5e81df2a2, so a mock of the index
// intercepts nothing and the real lookup answers 401 `unknown_key` for the test bearer (#4821).
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    principalLookup: () => {
      const lookup = real.principalLookup()
      return {
        ...restrictedPrincipalLookup(lookup, {
          scopes: ['page:write'],
          workspaceId: pin.workspaceId,
        }),
        actorOwnsOrBelongs: lookup.actorOwnsOrBelongs,
      }
    },
  }
})

const ORIGIN = 'http://localhost'
const CSV = 'email,role\nnew.person@example.test,member\n'
let store: typeof import('@learning-hub/db')
let owner: TestOwner
let inviteMail: typeof import('@/server/handlers/admin/invite-mail/route')
let dryRun: typeof import('@/server/handlers/admin/members/import/route')
let commit: typeof import('@/server/handlers/admin/members/import/commit/route')
let workspaceId: string

const asKey = (path: string, method: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Invite refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pin.workspaceId = workspaceId
  inviteMail = await import('@/server/handlers/admin/invite-mail/route')
  dryRun = await import('@/server/handlers/admin/members/import/route')
  commit = await import('@/server/handlers/admin/members/import/commit/route')
})

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key is refused every route that hands out an invitation', () => {
  it('cannot read the invitation mail state', async () => {
    await refusal(
      await inviteMail.GET(asKey(`/api/admin/invite-mail?workspaceId=${workspaceId}`, 'GET')),
    )
  })

  it('cannot resend an invitation', async () => {
    await refusal(
      await inviteMail.POST(
        asKey('/api/admin/invite-mail', 'POST', { workspaceId, inviteId: 'invite-test' }),
      ),
    )
  })

  it('cannot classify a CSV of people to invite', async () => {
    await refusal(
      await dryRun.POST(asKey('/api/admin/members/import', 'POST', { workspaceId, csv: CSV })),
    )
  })

  it('cannot commit an import', async () => {
    await refusal(
      await commit.POST(
        asKey('/api/admin/members/import/commit', 'POST', { workspaceId, csv: CSV }),
      ),
    )
  })
})

describe('the owner reaches the same routes', () => {
  it('reads the invitation mail state', async () => {
    const res = await inviteMail.GET(
      owner.request(`/api/admin/invite-mail?workspaceId=${workspaceId}`),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ rows: [] })
  })

  it('runs the CSV dry run and classifies the row as would-invite', async () => {
    const res = await dryRun.POST(
      owner.request('/api/admin/members/import', {
        method: 'POST',
        json: { workspaceId, csv: CSV },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { counts?: Record<string, number> }
    expect(Object.values(body.counts ?? {})).toContain(1)
  })
})
