/**
 * A bundle is stored bytes, so making one is charged to the plan's storage cap (#2889).
 *
 * `packages/db/src/repos/storage-usage.ts` counts `export_bundles.size_bytes` toward the workspace's
 * hosted storage, and the export routes never checked the cap, so a workspace could keep minting
 * bundles past it. The size only exists once the bundle is built, so the repo takes a `beforeWrite`
 * hook that runs after the build and before the insert: a refusal there leaves no row behind.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { ApiError } from '../src/lib/api'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-bundle-cap-')), 'db.sqlite')

const plan = vi.hoisted(() => ({ pending: [] as number[], refuse: false }))

vi.mock('@/server/plan-guard', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/server/plan-guard')>()
  return {
    ...original,
    guardHostedWrite: (input: { pending?: number }) => {
      plan.pending.push(input.pending ?? -1)
      if (plan.refuse) {
        throw new ApiError(403, 'Storage is full', { code: 'limit_exceeded' }, 'LIMIT_REFUSAL_CODE')
      }
    },
  }
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- handler modules are loaded dynamically
let H: Record<string, any>
let db: typeof import('@learning-hub/db')
let ws = ''
let owner = ''
let session: TestOwner

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...(session?.request('/').headers ? Object.fromEntries(session.request('/').headers) : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const bundleCount = () =>
  (db.getDb().select().from(db.exportBundles).all() as { workspaceId: string }[]).filter(
    (row) => row.workspaceId === ws,
  ).length

beforeAll(async () => {
  db = await import('@learning-hub/db')
  H = { list: await import('@/server/handlers/admin/export-bundles/route') }
  const made = db.createWorkspace({
    name: 'Cap Team',
    slug: 'cap-team',
    creatorId: 'u-cap',
    creatorEmail: 'owner@cap.test',
    creatorLanguage: 'en',
  })
  ws = made.workspaceId
  owner = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === ws)!.id
  session = await makeTestOwner({ adoptActorId: 'u-cap' })
})

it('charges the bundle it is about to store, with the size the row ends up carrying', async () => {
  plan.refuse = false
  plan.pending.length = 0
  const res = await H.list.POST(
    req('admin/export-bundles', 'POST', { workspaceId: ws, actorId: owner }),
  )
  expect(res.status).toBe(201)
  expect(plan.pending).toHaveLength(1)
  const stored = db
    .getDb()
    .select()
    .from(db.exportBundles)
    .all()
    .filter((row: { workspaceId: string }) => row.workspaceId === ws) as { sizeBytes: number }[]
  expect(plan.pending[0]).toBe(stored[stored.length - 1].sizeBytes)
})

it('leaves no bundle behind when the cap refuses it', async () => {
  const before = bundleCount()
  plan.refuse = true
  const res = await H.list.POST(
    req('admin/export-bundles', 'POST', { workspaceId: ws, actorId: owner }),
  )
  expect(res.status).toBe(403)
  expect(bundleCount()).toBe(before)
})
