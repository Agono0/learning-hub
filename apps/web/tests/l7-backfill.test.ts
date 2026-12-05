/** Lane L7: the backfill route - counted, confirmed, idempotent, quota-bound (ARH-001). */
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-backfill-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const W = 'ws-backfill'
let auto: typeof import('@/server/handlers/automations/route')
let backfill: typeof import('@/server/handlers/automations/[id]/backfill/route')
let runsRoute: typeof import('@/server/handlers/automations/[id]/runs/route')
let db: typeof import('@learning-hub/db')
beforeAll(async () => {
  seatWorkspace('ws-backfill')
  auto = await import('@/server/handlers/automations/route')
  backfill = await import('@/server/handlers/automations/[id]/backfill/route')
  runsRoute = await import('@/server/handlers/automations/[id]/runs/route')
  db = await import('@learning-hub/db')
})

const rule = {
  name: 'Welcome',
  trigger: { type: 'form_submitted', formId: '' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'Hi {{payload.name}}' } }],
}

async function makeRule(over: Record<string, unknown> = {}) {
  const res = await auto.POST(
    req('automations', 'POST', {
      workspaceId: W,
      actorId: ownerActorId(),
      rule: { ...rule, ...over },
    }),
  )
  expect(res.status).toBe(201)
  return (await res.json()).rule
}

it('plans, runs once per matching response, names the runs backfill, and never doubles', async () => {
  const form = db.createForm({
    databaseId: 'db1',
    workspaceId: W,
    ownerId: ownerActorId(),
    title: 'Intake',
    settings: {},
  })
  for (const name of ['Old', 'New'])
    db.recordSubmission({
      formId: form.id,
      formVersionId: null,
      databaseId: 'db1',
      values: { name },
    })
  const made = await makeRule({ trigger: { type: 'form_submitted', formId: form.id } })

  // The enable screen's count and sample, storing nothing (ARH-001 rule 2, ARH-002).
  const before = await (
    await backfill.GET(req(`automations/${made.id}/backfill?workspaceId=${W}`), ctx(made.id))
  ).json()
  expect(before.eligible).toBe(true)
  expect(before.matched).toBe(2)
  expect(before.runnable).toBe(2)
  expect(before.sample.actions[0].params.title).toBe('Hi Old')
  expect(
    (await (await runsRoute.GET(req(`x?workspaceId=${W}`), ctx(made.id))).json()).runs,
  ).toHaveLength(0)

  // The one deliberate act: one run per matching response, named backfill in the history.
  const done = await (
    await backfill.POST(req('automations/x', 'POST', { workspaceId: W }), ctx(made.id))
  ).json()
  expect(done).toMatchObject({ matched: 2, ran: 2, duplicates: 0, failed: 0 })
  const runs = (await (await runsRoute.GET(req(`x?workspaceId=${W}`), ctx(made.id))).json()).runs
  expect(runs).toHaveLength(2)
  expect(runs.every((r: { kind: string }) => r.kind === 'backfill')).toBe(true)

  // A re-click under the same idempotency keys sends nothing twice (rule 3).
  const again = await (
    await backfill.POST(req('automations/x', 'POST', { workspaceId: W }), ctx(made.id))
  ).json()
  expect(again).toMatchObject({ matched: 2, ran: 0, duplicates: 2, failed: 0 })
})

it('refuses a rule with no stored history (rule 5) and a stranger workspace', async () => {
  const scheduled = await makeRule({
    trigger: { type: 'schedule', schedule: { every: 'day', at: '09:00', timeZone: 'UTC' } },
  })
  const get = await backfill.GET(
    req(`automations/${scheduled.id}/backfill?workspaceId=${W}`),
    ctx(scheduled.id),
  )
  expect((await get.json()).eligible).toBe(false)
  const post = await backfill.POST(
    req('automations/x', 'POST', { workspaceId: W }),
    ctx(scheduled.id),
  )
  expect(post.status).toBe(422)
  expect(
    (
      await backfill.GET(
        req(`automations/${scheduled.id}/backfill?workspaceId=other`),
        ctx(scheduled.id),
      )
    ).status,
  ).toBe(404)
})
