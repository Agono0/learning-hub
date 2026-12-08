/**
 * Planner reminders over HTTP (PLN-141, PLN-142, PLN-215): the fire time an offset gives for a block
 * start, the refusal for a block already past, and the offline reconcile that drops a stale reminder
 * with a count while a safety notice still arrives.
 */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { makeTestMember } from './helpers/member-session'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'planner-reminders-')), 'db.sqlite')

let H: RouteModules
const HOUR = 60 * 60 * 1000

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = routes({
    reminders: await import('@/server/handlers/planner/reminders/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
})

async function scope() {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Reminders' }))
  ).json()
  return `workspaceId=${w.id}`
}

it('gives the fire time of every offset, and refuses a block that already started', async () => {
  const q = await scope()
  const start = Date.now() + 3 * HOUR

  const soon = await H.reminders.GET(req(`planner/reminders?${q}&itemStart=${start}`))
  expect(soon.status).toBe(200)
  const { options } = await soon.json()
  expect(options).toHaveLength(6)
  expect(options[0]).toMatchObject({ minutes: 5, ok: true, refusal: null })
  expect(options[0].fireAt).toBe(start - 5 * 60_000)

  const past = await H.reminders.GET(req(`planner/reminders?${q}&itemStart=${Date.now() - HOUR}`))
  const pastOptions = (await past.json()).options
  expect(pastOptions.every((option: { ok: boolean }) => option.ok === false)).toBe(true)
  expect(pastOptions[0].refusal).toBe('past_item')
})

it('drops a stale reminder with a count but still delivers a safety notice', async () => {
  const q = await scope()
  const now = Date.now()
  const stale = { id: 'r1', kind: 'study', dueAt: now - 2 * HOUR, blockId: 'b1' }
  const safety = { id: 'r2', kind: 'safety', dueAt: now - 2 * HOUR, blockId: null }

  const res = await H.reminders.POST(
    req(`planner/reminders?${q}`, 'POST', {
      now,
      dropStale: true,
      queue: [stale, safety],
      blocks: {},
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.deliver.map((r: { id: string }) => r.id)).toEqual(['r2'])
  expect(body.dropped.map((d: { reminder: { id: string } }) => d.reminder.id)).toEqual(['r1'])
  expect(body.dropped[0].reason).toBe('stale')
  expect(body.notice).toMatchObject({ count: 1, windowMinutes: 60 })
  expect(body.record.settled).toEqual({ r1: 'dropped', r2: 'delivered' })
  expect(body.diagnostic).toEqual({ droppedCount: 1 })
})

it('drops a reminder whose block moved, and keeps a settled one out of the queue', async () => {
  const q = await scope()
  const now = Date.now()
  const moved = { id: 'r3', kind: 'study', dueAt: now, blockId: 'b9' }
  const settled = { id: 'r4', kind: 'exam', dueAt: now, blockId: null }

  const res = await H.reminders.POST(
    req(`planner/reminders?${q}`, 'POST', {
      now,
      dropStale: false,
      queue: [moved, settled],
      blocks: { b9: 'moved' },
      record: { settled: { r4: 'delivered' }, droppedCount: 0, diagnosticSent: true },
    }),
  )
  const body = await res.json()
  expect(body.dropped[0]).toMatchObject({ reason: 'block-changed' })
  expect(body.alreadySettled).toEqual(['r4'])
  expect(body.diagnostic).toBeNull()
})

/**
 * The member arm (#6794). This route reads no row of the learner's - the offsets come from
 * `itemStart` and the reconcile is a pure function over the queue the caller sends - so admitting a
 * member is a question about the capability and the seat, not about whose row a write lands in.
 */
it('a member seat holding study.state reads the offsets and reconciles its own queue', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Reminders seat' }))
  ).json()
  const q = `workspaceId=${w.id}`
  const member = await makeTestMember({ workspaceId: w.id, role: 'editor' })
  const start = Date.now() + 3 * HOUR

  const read = await H.reminders.GET(
    member.request(`/api/planner/reminders?${q}&itemStart=${start}`),
  )
  expect(read.status, await read.clone().text()).toBe(200)
  const { options } = await read.json()
  expect(options).toHaveLength(6)

  const now = Date.now()
  const post = await H.reminders.POST(
    member.request(`/api/planner/reminders?${q}`, {
      method: 'POST',
      json: { now, dropStale: true, queue: [], blocks: {} },
    }),
  )
  expect(post.status, await post.clone().text()).toBe(200)
  expect((await post.json()).deliver).toEqual([])
})

it('a viewer seat reaches the same route and is refused study.state', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(
      req('workspaces', 'POST', { action: 'create', name: 'Reminders viewer' }),
    )
  ).json()
  // The default role a join grants, which holds `content.read` and not `study.state`.
  const viewer = await makeTestMember({ workspaceId: w.id })
  const res = await H.reminders.GET(
    viewer.request(
      `/api/planner/reminders?workspaceId=${w.id}&itemStart=${Date.now() + HOUR}`,
    ),
  )
  expect(res.status, await res.clone().text()).toBe(403)
  expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
})
