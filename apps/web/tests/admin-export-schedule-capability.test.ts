/**
 * The export-schedule surface asks for `audit.read` (#4871).
 *
 * Every method called `requirePrincipal(req)` and `requirePrincipal(req, { workspaceId })` — a
 * workspace check, not a capability — and leaned on the repo's owner-role check. A key holding only
 * `page:read` therefore read the schedule, armed a weekly export and cleared it: a key minted by the
 * owner resolves to an owner principal (`packages/core/src/auth/principal.ts:223`). This is the
 * standing form of the bundle export: once armed, the workspace keeps exporting with no further call
 * from anyone.
 *
 * No scope in `packages/core/src/publicapi/scopes.ts` maps to `audit.read`, so the surface stays
 * owner-session-only. The repo's owner-role check stays too.
 *
 * The refusal is asserted against the stored schedule, not only the status: after the refused PUT
 * there is still no schedule row for the workspace.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-export-schedule-')), 'test.db')


const ORIGIN = 'http://localhost'

/** A real key carrying only the scopes this case refuses. No mock: the lookup runs. */
let key: RestrictedKey

let store: typeof import('@learning-hub/db')
let repo: typeof import('@learning-hub/db/repos/export-bundles')
let owner: TestOwner
let route: typeof import('@/server/handlers/admin/export-schedule/route')
let workspaceId: string
let ownerMemberId: string

const asKey = (path: string, method: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

const spec = () => ({
  workspaceId,
  actorId: ownerMemberId,
  cadence: 'weekly' as const,
  weekday: 1,
  hour: 3,
  timeZone: 'Africa/Cairo',
})

beforeAll(async () => {
  store = await import('@learning-hub/db')
  repo = await import('@learning-hub/db/repos/export-bundles')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Schedule refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN })
  ownerMemberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  route = await import('@/server/handlers/admin/export-schedule/route')
})

describe('a key without audit.read', () => {
  it('cannot read the schedule', async () => {
    await refusal(
      await route.GET(
        asKey(
          `/api/admin/export-schedule?workspaceId=${workspaceId}&actorId=${ownerMemberId}`,
          'GET',
        ),
      ),
    )
  })

  it('cannot arm a schedule, and none is stored', async () => {
    await refusal(await route.PUT(asKey('/api/admin/export-schedule', 'PUT', spec())))
    expect(repo.getSchedule(workspaceId, ownerMemberId)).toBeNull()
  })

  it('cannot clear a schedule', async () => {
    await refusal(
      await route.DELETE(
        asKey(
          `/api/admin/export-schedule?workspaceId=${workspaceId}&actorId=${ownerMemberId}`,
          'DELETE',
        ),
      ),
    )
  })
})

describe('the owner, whose session holds every capability', () => {
  it('arms the schedule', async () => {
    const res = await route.PUT(
      owner.request('/api/admin/export-schedule', { method: 'PUT', json: spec() }),
    )
    expect(res.status).toBe(200)
    expect(repo.getSchedule(workspaceId, ownerMemberId)).not.toBeNull()
  })
})
