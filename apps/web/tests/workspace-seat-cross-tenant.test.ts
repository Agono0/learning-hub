/**
 * The cross-tenant class, from the attacker's side: a key pinned to workspace A naming workspace B.
 *
 * Every route in the table reads a workspace id from the request. Before the seat check each of
 * these answered for a caller from another workspace; the assertion is the refusal, so this file
 * fails on revert. The reads are driven here; the writes are covered by the same one-line call and
 * are listed in the pull request rather than driven, because each needs a valid body to reach the
 * gate at all.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-seat-')), 'db.sqlite')

const A = 'ws-seat-a'
const B = 'ws-seat-b'
let key = ''

beforeAll(async () => {
  seatWorkspace(A)
  seatWorkspace(B)
  const keys = await import('@/server/handlers/api-keys/route')
  const res = await keys.POST(
    new Request('http://localhost/api/api-keys', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({
        workspaceId: A,
        actorId: ownerActorId(),
        label: 'workspace A',
        scopes: ['row:write'],
      }),
    }),
  )
  expect(res.status).toBe(201)
  key = (await res.json()).value
})

const get = (path: string) =>
  new Request(`http://localhost${path}`, {
    headers: { authorization: `Bearer ${key}`, host: 'localhost' },
  })

const reads: [string, string, number][] = [
  ['webhooks list', '/api/webhooks?workspaceId=ws-seat-b', 403],
  // The 403 here is the WORKSPACE refusal, not the id's: `readQuery` holds a key to its pin and
  // answers 403 wrong_workspace when the request names another workspace, before the route can look
  // any id up. It is the same 403 whether that workspace exists or not, so it says nothing about the
  // id. The id keeps its 404 for a caller with no pin, and for the caller's own workspace, where a
  // foreign endpoint id and an id that does not exist answer identically - see the case below.
  ['webhook read', '/api/webhooks/whk_x?workspaceId=ws-seat-b', 403],
  ['webhook deliveries', '/api/webhooks/whk_x/deliveries?workspaceId=ws-seat-b', 403],
  ['webhook events', '/api/webhooks/events?workspaceId=ws-seat-b', 403],
  ['automations list', '/api/automations?workspaceId=ws-seat-b', 403],
  ['automation date sources', '/api/automations/date-sources?workspaceId=ws-seat-b', 403],
  ['automation usage', '/api/automations/usage?workspaceId=ws-seat-b', 403],
  ['automation index', '/api/automation-index?workspaceId=ws-seat-b', 403],
  ['audit summary', '/api/admin/audit/summary?workspaceId=ws-seat-b&viewerMemberId=m', 403],
  ['admin flags', '/api/admin/flags?workspaceId=ws-seat-b', 403],
  ['operator actions', '/api/operator/actions?workspaceId=ws-seat-b', 403],
  ['operator areas', '/api/operator/areas?workspaceId=ws-seat-b', 403],
  ['operator audit', '/api/operator/audit?workspaceId=ws-seat-b', 403],
  ['operator grants', '/api/operator/grants?workspaceId=ws-seat-b', 403],
  ['vault health marks', '/api/vault/health/marks?workspaceId=ws-seat-b', 403],
  ['security quarantine', '/api/security/quarantine?workspaceId=ws-seat-b', 403],
  ['forms notices', '/api/forms/notices?since=2026-01-01T00:00:00.000Z&workspaceId=ws-seat-b', 403],
  ['library governance', '/api/online/library/governance?workspace=ws-seat-b', 403],
  ['handle available', '/api/me/handle-available?workspaceId=ws-seat-b&handle=someone', 403],
]

const modules: Record<
  string,
  () => Promise<{ GET: (r: Request, c?: unknown) => Promise<Response> }>
> = {
  'webhooks list': () => import('@/server/handlers/webhooks/route'),
  // These two take their id from the path, so their GET requires a context where the other
  // seventeen take it from the query. The map's shared type has the context optional because that
  // is what seventeen of them are, so these two bind the context they actually receive instead of
  // the map being widened to a shape no route has.
  'webhook read': async () => {
    const mod = await import('@/server/handlers/webhooks/[id]/route')
    return {
      GET: (r: Request, c?: unknown) => mod.GET(r, c as { params: Promise<{ id: string }> }),
    }
  },
  'webhook deliveries': async () => {
    const mod = await import('@/server/handlers/webhooks/[id]/deliveries/route')
    return {
      GET: (r: Request, c?: unknown) => mod.GET(r, c as { params: Promise<{ id: string }> }),
    }
  },
  'webhook events': () => import('@/server/handlers/webhooks/events/route'),
  'automations list': () => import('@/server/handlers/automations/route'),
  'automation date sources': () => import('@/server/handlers/automations/date-sources/route'),
  'automation usage': () => import('@/server/handlers/automations/usage/route'),
  'automation index': () => import('@/server/handlers/automation-index/route'),
  'audit summary': () => import('@/server/handlers/admin/audit/summary/route'),
  'admin flags': () => import('@/server/handlers/admin/flags/route'),
  'operator actions': () => import('@/server/handlers/operator/actions/route'),
  'operator areas': () => import('@/server/handlers/operator/areas/route'),
  'operator audit': () => import('@/server/handlers/operator/audit/route'),
  'operator grants': () => import('@/server/handlers/operator/grants/route'),
  'vault health marks': () => import('@/server/handlers/vault/health/marks/route'),
  'security quarantine': () => import('@/server/handlers/security/quarantine/route'),
  'forms notices': () => import('@/server/handlers/forms/notices/route'),
  'library governance': () => import('@/server/handlers/online/library/governance/route'),
  'handle available': () => import('@/server/handlers/me/handle-available/route'),
}

const ctx = { params: Promise.resolve({ id: 'whk_x', deliveryId: 'd1' }) }

it.each(reads)('%s refuses a key from another workspace', async (name, path, expected) => {
  const mod = await modules[name]!()
  const res = await mod.GET(get(path), ctx)
  expect(res.status).toBe(expected)
})

/**
 * The id's own answer, for the caller's own workspace: an endpoint that belongs to someone else and
 * an id that does not exist are indistinguishable, which is the rule the 403s above must not break.
 */
it('a foreign endpoint id and a ghost id answer the same in the caller’s own workspace', async () => {
  const id = await endpointInB()
  const route = await import('@/server/handlers/webhooks/[id]/route')
  const foreign = await route.GET(get(`/api/webhooks/${id}?workspaceId=${A}`), {
    params: Promise.resolve({ id }),
  } as never)
  const ghost = await route.GET(get(`/api/webhooks/whk_ghost?workspaceId=${A}`), {
    params: Promise.resolve({ id: 'whk_ghost' }),
  } as never)
  expect(foreign.status).toBe(404)
  expect(ghost.status).toBe(404)
})

/**
 * The writes, driven: with the seat check reverted each of these changes a row in workspace B.
 * Asserted the same way as the reads - the refusal is the expectation, so the file fails on revert.
 */
const post = (path: string, body: unknown) =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      host: 'localhost',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })

const patch = (path: string, body: unknown) =>
  new Request(`http://localhost${path}`, {
    method: 'PATCH',
    headers: {
      authorization: `Bearer ${key}`,
      host: 'localhost',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })

const del = (path: string) =>
  new Request(`http://localhost${path}`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${key}`, host: 'localhost' },
  })

async function endpointInB(): Promise<string> {
  const db = await import('@learning-hub/db')
  const core = await import('@learning-hub/core/webhooks')
  const made = db.webhooksRepo.createEndpoint({
    workspaceId: B,
    url: 'https://example.com/hook',
    events: core.subscribableEvents().slice(0, 1),
    ownHosts: ['localhost'],
  } as never) as { endpoint: { id: string } }
  return made.endpoint.id
}

it('webhooks create refuses to mint an endpoint, and its secret, in another workspace', async () => {
  const core = await import('@learning-hub/core/webhooks')
  const route = await import('@/server/handlers/webhooks/route')
  const res = await route.POST(
    post('/api/webhooks', {
      workspaceId: B,
      url: 'https://example.com/attacker',
      events: core.subscribableEvents().slice(0, 1),
    }),
  )
  expect(res.status).toBe(403)
  expect(JSON.stringify(await res.json())).not.toContain('secret')
})

it('webhooks rotate refuses to rewrite another workspace secret', async () => {
  const id = await endpointInB()
  const route = await import('@/server/handlers/webhooks/[id]/rotate/route')
  const res = await route.POST(post(`/api/webhooks/${id}/rotate`, { workspaceId: B }), {
    params: Promise.resolve({ id }),
  } as never)
  expect(res.status).toBe(403)
})

it('webhooks patch refuses to rewrite another workspace endpoint', async () => {
  const id = await endpointInB()
  const route = await import('@/server/handlers/webhooks/[id]/route')
  const res = await route.PATCH(
    patch(`/api/webhooks/${id}`, { workspaceId: B, url: 'https://example.com/evil' }),
    { params: Promise.resolve({ id }) } as never,
  )
  expect(res.status).toBe(403)
})

it('webhooks delete refuses to remove another workspace endpoint', async () => {
  const id = await endpointInB()
  const route = await import('@/server/handlers/webhooks/[id]/route')
  const res = await route.DELETE(del(`/api/webhooks/${id}?workspaceId=${B}`), {
    params: Promise.resolve({ id }),
  } as never)
  expect(res.status).toBe(403)
})

it('webhooks enable refuses to switch on another workspace endpoint', async () => {
  const id = await endpointInB()
  const route = await import('@/server/handlers/webhooks/[id]/enable/route')
  const res = await route.POST(post(`/api/webhooks/${id}/enable`, { workspaceId: B }), {
    params: Promise.resolve({ id }),
  } as never)
  expect(res.status).toBe(403)
})

it('automations create refuses to write a rule into another workspace', async () => {
  const route = await import('@/server/handlers/automations/route')
  const res = await route.POST(
    post('/api/automations', {
      workspaceId: B,
      actorId: ownerActorId(),
      rule: {
        name: 'from another workspace',
        trigger: { type: 'event', event: 'quest.completed' },
        conditions: [],
        actions: [{ type: 'send_notification', params: { title: 'x' } }],
      },
    }),
  )
  expect(res.status).toBe(403)
})

it('automations from-template refuses to write a rule into another workspace', async () => {
  const route = await import('@/server/handlers/automations/from-template/route')
  const res = await route.POST(
    post('/api/automations/from-template', {
      workspaceId: B,
      actorId: ownerActorId(),
      templateId: 'track-in-database',
      fills: {},
    }),
  )
  expect(res.status).toBe(403)
})

it('vault health marks refuse to write into another workspace', async () => {
  const route = await import('@/server/handlers/vault/health/marks/route')
  const res = await route.POST(
    post('/api/vault/health/marks', { workspaceId: B, groupKey: 'g', itemIds: [] }),
  )
  expect(res.status).toBe(403)
})

it('the operator console refuses to run an action against another workspace', async () => {
  const route = await import('@/server/handlers/operator/actions/route')
  const res = await route.POST(
    post('/api/operator/actions', {
      workspaceId: B,
      action: 'reset-job-lock',
      reason: 'cross-tenant probe',
    }),
  )
  expect(res.status).toBe(403)
})

it('webhooks disable refuses to switch off another workspace endpoint', async () => {
  const id = await endpointInB()
  const route = await import('@/server/handlers/webhooks/[id]/disable/route')
  const res = await route.POST(post(`/api/webhooks/${id}/disable`, { workspaceId: B }), {
    params: Promise.resolve({ id }),
  } as never)
  expect(res.status).toBe(403)
})

it('webhooks replay refuses to replay another workspace delivery', async () => {
  const id = await endpointInB()
  const route = await import('@/server/handlers/webhooks/[id]/deliveries/[deliveryId]/replay/route')
  const res = await route.POST(
    post(`/api/webhooks/${id}/deliveries/dlv_1/replay`, { workspaceId: B }),
    { params: Promise.resolve({ id, deliveryId: 'dlv_1' }) } as never,
  )
  expect(res.status).toBe(403)
})

it('admin audit verify refuses to walk another workspace chain', async () => {
  const route = await import('@/server/handlers/admin/audit/verify/route')
  const res = await route.POST(
    post('/api/admin/audit/verify', { workspaceId: B, viewerMemberId: 'someone' }),
  )
  expect(res.status).toBe(403)
})

it('operator grants refuse to open a grant in another workspace', async () => {
  const route = await import('@/server/handlers/operator/grants/route')
  const res = await route.POST(
    post('/api/operator/grants', {
      workspaceId: B,
      reason: 'support',
      hours: 1,
      approverId: 'someone',
    }),
  )
  expect(res.status).toBe(403)
})

it('operator grant reads refuse to record a read in another workspace', async () => {
  const route = await import('@/server/handlers/operator/grants/reads/route')
  const res = await route.POST(
    post('/api/operator/grants/reads', {
      workspaceId: B,
      grantId: 'grt_1',
      kind: 'content',
      count: 1,
    }),
  )
  expect(res.status).toBe(403)
})

it('library governance refuses to record answers in another workspace', async () => {
  const route = await import('@/server/handlers/online/library/governance/route')
  const res = await route.POST(
    post('/api/online/library/governance', {
      workspaceId: B,
      answers: { memberThemeDecided: true, contrastMinimumChosen: true, exitPlanStated: true },
    }),
  )
  expect(res.status).toBe(403)
})

it('the owner is not the cross-tenant case: their own session may name the id it is seated in', async () => {
  // The seat stops a pinned caller crossing a boundary. The owner's session holds the install, so an
  // id with a row behind it is the owner's own and the route answers it; the owner's key is pinned
  // all the same and is refused below. The id is seated here rather than assumed, because the guard
  // is strict for the owner too: a session naming an id with no row is refused, which is the lane
  // this file's fixtures seat rather than the guard being relaxed.
  seatWorkspace('ws-seat-unseated')
  const index = await import('@/server/handlers/automation-index/route')
  const own = await index.GET(
    new Request('http://localhost/api/automation-index?workspaceId=ws-seat-unseated', {
      headers: ownerHeaders(),
    }),
  )
  expect(own.status).toBe(200)
  expect((await own.json()).rules).toEqual([])

  const keyed = await index.GET(get('/api/automation-index?workspaceId=ws-seat-unseated'))
  expect(keyed.status).toBe(403)
})
