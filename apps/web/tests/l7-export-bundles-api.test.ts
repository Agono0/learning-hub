/** Lane L7: export bundle and schedule routes (spec 15.84 SCX-001..003), owner only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-bundles-')), 'db.sqlite')
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- handler modules are loaded dynamically
let H: Record<string, any>
let ws = ''
let owner = ''
// The verified session of the workspace owner; every request carries its cookie.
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
const q = () => `workspaceId=${ws}&actorId=${owner}`

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  H = {
    list: await import('@/server/handlers/admin/export-bundles/route'),
    pin: await import('@/server/handlers/admin/export-bundles/[id]/route'),
    dl: await import('@/server/handlers/admin/export-bundles/[id]/download/route'),
    sched: await import('@/server/handlers/admin/export-schedule/route'),
  }
  const made = db.createWorkspace({
    name: 'Bundle Team',
    slug: 'bundle-team',
    creatorId: 'u-bundle',
    creatorEmail: 'owner@bundle.test',
    creatorLanguage: 'en',
  })
  ws = made.workspaceId
  owner = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === ws)!.id
  // The session acts as the workspace's owner member, so it adopts that member's actor id, not the
  // member row's id: the routes check the claim against `memberActorId(workspaceId, memberId)`.
  session = await makeTestOwner({ adoptActorId: 'u-bundle' })
  expect(owner).not.toBe('u-bundle')
})

it('makes a bundle, lists it and downloads a zip', async () => {
  const made = await H.list.POST(
    req('admin/export-bundles', 'POST', { workspaceId: ws, actorId: owner }),
  )
  expect(made.status).toBe(201)
  const { bundle } = await made.json()
  expect(bundle.bytesB64).toBeUndefined()
  const { bundles } = await (await H.list.GET(req(`admin/export-bundles?${q()}`))).json()
  expect(bundles).toHaveLength(1)
  const res = await H.dl.GET(req(`x?${q()}`), { params: Promise.resolve({ id: bundle.id }) })
  expect(res.headers.get('content-type')).toBe('application/zip')
  const bytes = new Uint8Array(await res.arrayBuffer())
  expect([bytes[0], bytes[1]]).toEqual([0x50, 0x4b])
})

it('pins, and answers 404 for an unknown bundle', async () => {
  const { bundles } = await (await H.list.GET(req(`admin/export-bundles?${q()}`))).json()
  const ok = await H.pin.PATCH(
    req('x', 'PATCH', { workspaceId: ws, actorId: owner, pinned: true }),
    {
      params: Promise.resolve({ id: bundles[0].id }),
    },
  )
  expect((await ok.json()).bundle.pinned).toBe(true)
  const no = await H.pin.PATCH(
    req('x', 'PATCH', { workspaceId: ws, actorId: owner, pinned: true }),
    {
      params: Promise.resolve({ id: 'nope' }),
    },
  )
  expect(no.status).toBe(404)
})

it('sets, reads and clears the schedule; refuses a bad hour; refuses a non-owner', async () => {
  const put = await H.sched.PUT(
    req('admin/export-schedule', 'PUT', {
      workspaceId: ws,
      actorId: owner,
      cadence: 'weekly',
      weekday: 1,
      hour: 3,
      timeZone: 'Africa/Cairo',
    }),
  )
  expect(put.status).toBe(200)
  const got = await (await H.sched.GET(req(`admin/export-schedule?${q()}`))).json()
  expect(got.schedule.enabled).toBe(true)
  expect(got.schedule.nextRunAt).toBeGreaterThan(Date.now())
  const bad = await H.sched.PUT(
    req('admin/export-schedule', 'PUT', {
      workspaceId: ws,
      actorId: owner,
      cadence: 'weekly',
      weekday: 1,
      hour: 30,
      timeZone: 'UTC',
    }),
  )
  expect(bad.status).toBe(422)
  const stranger = await H.sched.GET(req(`admin/export-schedule?workspaceId=${ws}&actorId=nobody`))
  expect(stranger.status).toBe(403)
  const del = await H.sched.DELETE(req(`admin/export-schedule?${q()}`, 'DELETE'))
  expect((await del.json()).cleared).toBe(true)
})

it('refuses a request with no verified session, even with a valid owner id in the query', async () => {
  const bare = new Request(`http://localhost/api/admin/export-bundles?${q()}`)
  const res = await H.list.GET(bare)
  expect([401, 403]).toContain(res.status)
  const forged = await H.list.GET(
    new Request(
      `http://localhost/api/admin/export-bundles?workspaceId=${ws}&actorId=someone-else`,
      {
        headers: Object.fromEntries(session.request('/').headers),
      },
    ),
  )
  expect(forged.status).toBe(403)
})
