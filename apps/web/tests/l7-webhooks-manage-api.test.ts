/** WMG-001 to WMG-003 through the route handlers: health on the list, replay, disable/enable,
 *  audited rotate, and the owner-header rule on every new route. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7wmg-api-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  Req(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const raw = (path: string, method: string, body: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const W = 'ws-l7wmg'
let hooks: typeof import('@/server/handlers/webhooks/route')
let rotate: typeof import('@/server/handlers/webhooks/[id]/rotate/route')
let disable: typeof import('@/server/handlers/webhooks/[id]/disable/route')
let enable: typeof import('@/server/handlers/webhooks/[id]/enable/route')
let replay: typeof import('@/server/handlers/webhooks/[id]/deliveries/[deliveryId]/replay/route')
beforeAll(async () => {
  seatWorkspace(W)
  hooks = await import('@/server/handlers/webhooks/route')
  rotate = await import('@/server/handlers/webhooks/[id]/rotate/route')
  disable = await import('@/server/handlers/webhooks/[id]/disable/route')
  enable = await import('@/server/handlers/webhooks/[id]/enable/route')
  replay = await import('@/server/handlers/webhooks/[id]/deliveries/[deliveryId]/replay/route')
})

async function makeEndpoint(url = 'https://hooks.example.com/in') {
  const res = await hooks.POST(
    req('webhooks', 'POST', { workspaceId: W, url, events: ['goal.completed'] }),
  )
  expect(res.status).toBe(201)
  return (await res.json()) as { endpoint: { id: string }; secret: string }
}

it('every management route refuses a request without a principal', async () => {
  const { endpoint } = await makeEndpoint()
  const body = { workspaceId: W }
  for (const res of [
    await rotate.POST(raw(`webhooks/${endpoint.id}/rotate`, 'POST', body), ctx(endpoint.id)),
    await disable.POST(raw(`webhooks/${endpoint.id}/disable`, 'POST', body), ctx(endpoint.id)),
    await enable.POST(raw(`webhooks/${endpoint.id}/enable`, 'POST', body), ctx(endpoint.id)),
    await replay.POST(raw(`webhooks/${endpoint.id}/deliveries/dlv_x/replay`, 'POST', body), {
      params: Promise.resolve({ id: endpoint.id, deliveryId: 'dlv_x' }),
    }),
  ]) {
    expect(res.status).toBe(401)
  }
})

it('lists endpoints with derived health, failing first (WMG-001 rules 1 to 3)', async () => {
  const { endpoint: sick } = await makeEndpoint('https://hooks.example.com/sick')
  const { endpoint: well } = await makeEndpoint('https://hooks.example.com/well')
  const { webhooksRepo } = await import('@learning-hub/db')
  webhooksRepo.recordAttempt({
    endpointId: sick.id,
    eventId: 'evt_x',
    attempt: 1,
    ok: false,
    responseStatus: 500,
    nextAttemptAt: Date.now() + 60_000,
  })
  const res = await hooks.GET(req(`webhooks?workspaceId=${W}`))
  const { endpoints } = (await res.json()) as {
    endpoints: { id: string; health: string; lastDeliveryAt: number | null }[]
  }
  const mine = endpoints.filter((e) => [sick.id, well.id].includes(e.id))
  expect(mine[0]!.id).toBe(sick.id)
  expect(mine.find((e) => e.id === sick.id)!.health).toBe('failing')
  expect(mine.find((e) => e.id === well.id)!.health).toBe('healthy')
})

it('replay queues the delivery again and emits the replayed event (WMG-002 rule 5)', async () => {
  const { endpoint } = await makeEndpoint('https://hooks.example.com/replay')
  const { webhooksRepo } = await import('@learning-hub/db')
  const { delivery } = webhooksRepo.recordAttempt({
    endpointId: endpoint.id,
    eventId: 'evt_r',
    attempt: 1,
    ok: false,
    responseStatus: 500,
    body: '{"a":1}',
  })
  const res = await replay.POST(
    req(`webhooks/${endpoint.id}/deliveries/${delivery.id}/replay`, 'POST', { workspaceId: W }),
    { params: Promise.resolve({ id: endpoint.id, deliveryId: delivery.id }) },
  )
  expect(res.status).toBe(201)
  const { delivery: queued } = (await res.json()) as {
    delivery: { id: string; status: string; deliveryKey: string }
  }
  expect(queued.status).toBe('retrying')
  expect(queued.deliveryKey).toBe(`${delivery.deliveryKey}:replay:1`)
  // A missing delivery answers the machine code, not a 500.
  const miss = await replay.POST(
    req(`webhooks/${endpoint.id}/deliveries/dlv_nope/replay`, 'POST', { workspaceId: W }),
    { params: Promise.resolve({ id: endpoint.id, deliveryId: 'dlv_nope' }) },
  )
  expect(miss.status).toBe(404)
  expect(((await miss.json()) as { detail: { code: string } }).detail.code).toBe('delivery_missing')
})

it('disable stops and keeps, enable resumes; rotate shows once and audits (WMG-003)', async () => {
  const { endpoint } = await makeEndpoint('https://hooks.example.com/toggle')
  const off = await disable.POST(
    req(`webhooks/${endpoint.id}/disable`, 'POST', { workspaceId: W }),
    ctx(endpoint.id),
  )
  expect(off.status).toBe(200)
  const offBody = (await off.json()) as {
    endpoint: { enabled: boolean; disabledAt: number | null }
  }
  expect(offBody.endpoint.enabled).toBe(false)
  expect(offBody.endpoint.disabledAt).not.toBeNull()

  const on = await enable.POST(
    req(`webhooks/${endpoint.id}/enable`, 'POST', { workspaceId: W }),
    ctx(endpoint.id),
  )
  const onBody = (await on.json()) as {
    endpoint: { enabled: boolean; disabledAt: number | null; failureCount: number }
  }
  expect(onBody.endpoint).toMatchObject({ enabled: true, disabledAt: null, failureCount: 0 })

  const rot = await rotate.POST(
    req(`webhooks/${endpoint.id}/rotate`, 'POST', { workspaceId: W }),
    ctx(endpoint.id),
  )
  expect(rot.status).toBe(200)
  const rotBody = (await rot.json()) as {
    secret: string
    endpoint: { rotating: boolean; secretPrevExpiresAt: number | null }
  }
  expect(rotBody.secret.startsWith('whsec_')).toBe(true)
  expect(rotBody.endpoint.rotating).toBe(true)
  expect(rotBody.endpoint.secretPrevExpiresAt).not.toBeNull()

  // The four audit rows exist with the actor and the time (WMG-003 rule 8).
  const { getDb } = await import('@learning-hub/db')
  const { workspaceAuditLog } = await import('@learning-hub/db')
  const { eq, and } = await import('drizzle-orm')
  const rows = getDb()
    .select()
    .from(workspaceAuditLog)
    .where(and(eq(workspaceAuditLog.workspaceId, W), eq(workspaceAuditLog.target, endpoint.id)))
    .all()
  const actions = rows.map((r) => r.action).sort()
  expect(actions).toEqual(['webhook.disabled', 'webhook.enabled', 'webhook.secret.rotated'])
  for (const r of rows) {
    expect(r.actor.length).toBeGreaterThan(0)
    expect(Number.isNaN(Date.parse(r.at))).toBe(false)
  }
})
