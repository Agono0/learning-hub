/**
 * The workspace-delete family's three writes consult `danger.delete-workspace`.
 *
 * The family's GET has named the capability since it was written, and its comment says why: the
 * read names a workspace and the delete pending against it. The three POSTs - schedule, cancel and
 * confirm - refused on identity alone, so the capability that gates the read was not consulted by
 * the writes that change the thing the read describes. Confirm is the call that completes a delete.
 *
 * The refusal half uses a key carrying `page:write`, which holds content capabilities and no
 * danger ones, so each POST must answer 403 `capability_missing`. The positive half then runs the
 * same three calls with the owner's own session, which holds `*`, so the gate is shown to be the
 * credential and not the route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ws-delete-gate-')), 'api.db')

/** Read at request time: the workspace the key is scoped to is created in `beforeAll`. */
let keyWorkspaceId = 'ws-test'

// Mocked where `apps/web/src/lib/auth.ts` reads the lookup from. #4814 (5e81df2a2) moved that
// import off the `@learning-hub/db` index and onto this deep module, so a mock on the index
// intercepted nothing: the real `authenticateKey` ran, refused the test bearer as `key_refused`,
// and every keyed request answered 401 before any route code ran.
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    principalLookup: () =>
      restrictedPrincipalLookup(real.principalLookup(), { workspaceId: keyWorkspaceId }),
  }
})

const ORIGIN = 'http://localhost:3000'
const HEADERS = restrictedBearerHeaders(ORIGIN)

/** A POST authenticated by the restricted key. No cookie, so the session branch cannot answer. */
const keyed = (path: string, body: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method: 'POST',
    headers: { ...HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

let schedule: typeof import('@/server/handlers/admin/workspace/delete/route')
let cancel: typeof import('@/server/handlers/admin/workspace/delete/cancel/route')
let confirm: typeof import('@/server/handlers/admin/workspace/delete/confirm/route')
let owner: TestOwner
let workspaceId: string
let memberId: string
const workspaceName = 'Delete me'

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB as string })
  owner = await makeTestOwner({ origin: ORIGIN })
  schedule = await import('@/server/handlers/admin/workspace/delete/route')
  cancel = await import('@/server/handlers/admin/workspace/delete/cancel/route')
  confirm = await import('@/server/handlers/admin/workspace/delete/confirm/route')

  const created = db.createWorkspace({
    name: workspaceName,
    slug: `ws-delete-gate-${Date.now()}`,
    creatorId: 'u-ws-delete',
    creatorEmail: 'ws-delete@example.test',
    creatorLanguage: 'en',
  })
  workspaceId = created.workspaceId as string
  // The creator row is the workspace's owner seat. The body names the member, and the claim is
  // matched against that row's actor, so the row is pointed at the paired owner: then the claim
  // matches the caller and the capability is the only thing left to decide.
  const member = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .where(eq(db.workspaceMembers.workspaceId, workspaceId))
    .get()
  memberId = member!.id
  db.getDb()
    .update(db.workspaceMembers)
    .set({ actorId: owner.actorId })
    .where(eq(db.workspaceMembers.id, memberId))
    .run()
  keyWorkspaceId = workspaceId
})

const refused = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key that carries no danger capability', () => {
  it('cannot schedule a workspace delete', async () => {
    const res = await schedule.POST(
      keyed('/api/admin/workspace/delete', {
        workspaceId,
        actorId: memberId,
        typedName: workspaceName,
      }),
    )
    await refused(res)
  })

  it('cannot cancel a scheduled delete', async () => {
    const res = await cancel.POST(
      keyed('/api/admin/workspace/delete/cancel', { workspaceId, actorId: memberId }),
    )
    await refused(res)
  })

  it('cannot confirm a delete', async () => {
    const res = await confirm.POST(
      keyed('/api/admin/workspace/delete/confirm', {
        workspaceId,
        actorId: memberId,
        freshConfirmation: true,
      }),
    )
    await refused(res)
  })
})

describe("the owner's own session", () => {
  it('schedules, cancels and is not refused for the capability', async () => {
    const scheduled = await schedule.POST(
      owner.request('/api/admin/workspace/delete', {
        method: 'POST',
        json: { workspaceId, actorId: memberId, typedName: workspaceName },
      }),
    )
    expect(scheduled.status).toBe(200)

    const canceled = await cancel.POST(
      owner.request('/api/admin/workspace/delete/cancel', {
        method: 'POST',
        json: { workspaceId, actorId: memberId },
      }),
    )
    expect(canceled.status).toBe(200)

    const confirmed = await confirm.POST(
      owner.request('/api/admin/workspace/delete/confirm', {
        method: 'POST',
        json: { workspaceId, actorId: memberId, freshConfirmation: true },
      }),
    )
    // Nothing is scheduled any more, so this may refuse - but never for the capability.
    expect(confirmed.status).not.toBe(403)
    const body = await confirmed.json().catch(() => ({}))
    expect(body.code).not.toBe('capability_missing')
  })
})
