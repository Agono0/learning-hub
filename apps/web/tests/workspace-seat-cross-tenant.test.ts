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
  ['webhook read', '/api/webhooks/whk_x?workspaceId=ws-seat-b', 404],
  ['webhook deliveries', '/api/webhooks/whk_x/deliveries?workspaceId=ws-seat-b', 404],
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
  'webhook read': () => import('@/server/handlers/webhooks/[id]/route'),
  'webhook deliveries': () => import('@/server/handlers/webhooks/[id]/deliveries/route'),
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
