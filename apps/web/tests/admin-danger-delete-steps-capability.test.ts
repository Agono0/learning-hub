/**
 * The two follow-on steps of a workspace delete ask for `danger.delete-workspace` before they act.
 *
 * `admin/workspace/delete/route.ts` schedules the delete, and #4713/#4752 cover that POST and its
 * GET. The other two steps had no test at all: `delete/cancel` and `delete/confirm` each call
 * `requirePrincipal(req, { capability: 'danger.delete-workspace', workspaceId })` after the body is
 * parsed, so the capability is asked for the workspace the body names. No scope in
 * `packages/core/src/publicapi/scopes.ts` grants that capability, so a key is refused whatever it
 * carries - and a key made by the owner is an owner principal, which is why the repo-wide sweeps
 * cannot see this: an anonymous caller is refused 401 first and the owner's session holds `*`.
 *
 * What the refusals are worth: cancelling is a one-action write (ADX-006 rule 3) and confirming is
 * the step that removes the hosted rows (rule 4). A step that stops asking would let any key in the
 * owner's name cancel a scheduled delete or complete one.
 *
 * The owner's own walk through both transitions is here too, so the test cannot pass by refusing
 * everyone: schedule, cancel, schedule again, confirm once the grace period is due.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-danger-steps-')), 'test.db')

/** The pin the stub key carries; the routes name a workspace in the body and the pin follows it. */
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
          scopes: ['page:read'],
          workspaceId: pin.workspaceId,
        }),
        // The seat is the real one: the owner holds it, so a seat refusal cannot stand in for the
        // capability refusal this file is about.
        actorOwnsOrBelongs: lookup.actorOwnsOrBelongs,
      }
    },
  }
})

const ORIGIN = 'http://localhost'
const WORKSPACE_NAME = 'Danger steps'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let cancelRoute: typeof import('@/server/handlers/admin/workspace/delete/cancel/route')
let confirmRoute: typeof import('@/server/handlers/admin/workspace/delete/confirm/route')
let deleteRoute: typeof import('@/server/handlers/admin/workspace/delete/route')
let workspaceId: string
let memberId: string

/** A request carrying the restricted key. No cookie, so the session branch cannot answer for it. */
const asKey = (path: string, method: string, body: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  const created = store.createWorkspace({
    name: WORKSPACE_NAME,
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  })
  workspaceId = created.workspaceId
  pin.workspaceId = workspaceId
  memberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  cancelRoute = await import('@/server/handlers/admin/workspace/delete/cancel/route')
  confirmRoute = await import('@/server/handlers/admin/workspace/delete/confirm/route')
  deleteRoute = await import('@/server/handlers/admin/workspace/delete/route')
})

/** The workspace row as stored, which is where the delete marks land. */
const workspaceRow = () =>
  store.getDb().select().from(store.workspaces).where(eq(store.workspaces.id, workspaceId)).get()!

const schedule = () =>
  deleteRoute.POST(
    owner.request('/api/admin/workspace/delete', {
      method: 'POST',
      json: { workspaceId, actorId: memberId, typedName: WORKSPACE_NAME },
    }),
  )

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a workspace delete steps only for a principal that may delete workspaces', () => {
  it('refuses to cancel a scheduled delete without the danger capability', async () => {
    expect((await schedule()).status).toBe(200)
    const pending = store.pendingWorkspaceDeletion(workspaceId)
    expect(pending).not.toBeNull()

    await refusal(
      await cancelRoute.POST(
        asKey('/api/admin/workspace/delete/cancel', 'POST', { workspaceId, actorId: memberId }),
      ),
    )

    // Nothing was cancelled: the same row is still pending, inside its grace period, and the
    // workspace is still read-only rather than back to active.
    const after = store.pendingWorkspaceDeletion(workspaceId)
    expect(after?.id).toBe(pending?.id)
    expect(workspaceRow().state).toBe('read-only-deleting')
  })

  it('refuses to confirm a delete without the danger capability', async () => {
    await refusal(
      await confirmRoute.POST(
        asKey('/api/admin/workspace/delete/confirm', 'POST', {
          workspaceId,
          actorId: memberId,
          freshConfirmation: true,
        }),
      ),
    )
    // The workspace was not deleted, and the row is still only scheduled.
    expect(store.pendingWorkspaceDeletion(workspaceId)).not.toBeNull()
    expect(workspaceRow().deletedAt ?? null).toBeNull()
  })

  it('lets the owner cancel the scheduled delete in one action', async () => {
    const res = await cancelRoute.POST(
      owner.request('/api/admin/workspace/delete/cancel', {
        method: 'POST',
        json: { workspaceId, actorId: memberId },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ canceled: true })
    expect(store.pendingWorkspaceDeletion(workspaceId)).toBeNull()
  })

  it('lets the owner confirm once the grace period is due', async () => {
    expect((await schedule()).status).toBe(200)
    const pending = store.pendingWorkspaceDeletion(workspaceId)
    expect(pending).not.toBeNull()
    // The grace period is a stored date; bring it forward so the step is due now.
    store
      .getDb()
      .update(store.workspaceDeletions)
      .set({ scheduledFor: new Date(Date.now() - 60_000).toISOString() })
      .where(eq(store.workspaceDeletions.id, pending!.id))
      .run()

    const res = await confirmRoute.POST(
      owner.request('/api/admin/workspace/delete/confirm', {
        method: 'POST',
        json: { workspaceId, actorId: memberId, freshConfirmation: true },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ completed: true })
    expect(workspaceRow().deletedAt ?? null).not.toBeNull()
    expect(store.pendingWorkspaceDeletion(workspaceId)).toBeNull()
  })
})
