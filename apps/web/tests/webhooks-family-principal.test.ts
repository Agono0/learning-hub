/**
 * The webhook management API establishes its caller.
 *
 * All six handlers answered with no session read at all: the endpoint list, create, the
 * endpoint itself (GET/PATCH/DELETE), its deliveries, the secret rotation and the event
 * catalog. The workspace they act on comes from the query or the body, so without a guard an
 * unauthenticated caller could read another workspace's endpoints and rotate an endpoint's
 * signing secret. This test asserts the refusal for every method of every route in the family.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-webhooks-family-')), 'api.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const ROUTES: [string, string][] = [
  ['webhooks', 'GET'],
  ['webhooks', 'POST'],
  ['webhooks/catalog', 'GET'],
  ['webhooks/events', 'GET'],
  ['webhooks/[id]', 'GET'],
  ['webhooks/[id]', 'PATCH'],
  ['webhooks/[id]', 'DELETE'],
  ['webhooks/[id]/deliveries', 'GET'],
  ['webhooks/[id]/rotate', 'POST'],
  ['webhooks/[id]/disable', 'POST'],
  ['webhooks/[id]/enable', 'POST'],
  ['webhooks/[id]/deliveries', 'GET'],
  ['webhooks/[id]/deliveries/[deliveryId]/replay', 'POST'],
  ['webhooks/inbound', 'GET'],
  ['webhooks/inbound', 'POST'],
  ['webhooks/inbound/[id]', 'PATCH'],
  ['webhooks/inbound/[id]', 'DELETE'],
  ['webhooks/inbound/[id]/rotate', 'POST'],
  ['webhooks/inbound/[id]/test', 'POST'],
]

const ctx = { params: Promise.resolve({ id: 'wh-1' }) }

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('the webhook family without a principal', () => {
  for (const [path, method] of ROUTES) {
    it(`${method} /api/${path} refuses an unauthenticated caller`, async () => {
      const mod = (await import(`@/server/handlers/${path}/route`)) as unknown as Record<
        string,
        Handler | undefined
      >
      const handler = mod[method]
      expect(handler, `${path} exports ${method}`).toBeTypeOf('function')
      const url = `http://localhost:3000/api/${path.replace('[id]', 'wh-1').replace('[deliveryId]', 'dlv-1')}?workspaceId=ws-1`
      const res = await handler!(
        new Request(url, {
          method,
          headers: {
            host: 'localhost:3000',
            'sec-fetch-site': 'same-origin',
            'content-type': 'application/json',
          },
          body:
            method === 'GET' || method === 'DELETE'
              ? undefined
              : JSON.stringify({ workspaceId: 'ws-1', url: 'https://example.test/hook' }),
        }),
        ctx,
      )
      expect(res.status).toBe(401)
      expect(await res.json()).toMatchObject({ code: 'auth_required' })
    })
  }
  it('enforces each named key capability independently and keeps deletes session-only', async () => {
    const owner = await makeTestOwner()
    const { workspaceId } = mintRestrictedKey(owner, { scopes: ['webhooks:read'] })
    const keyFor = (scope: string) => mintRestrictedKey(owner, { scopes: [scope], workspaceId })
    const invoke = async (scope: string, path: string, method: string, body?: unknown) => {
      const key = keyFor(scope)
      const mod = (await import(`@/server/handlers/${path}/route`)) as unknown as Record<
        string,
        Handler | undefined
      >
      const url = `http://localhost:3000/api/${path.replace('[id]', 'wh-1').replace('[deliveryId]', 'dlv-1').replace('[deliveryId]', 'dlv-1')}?workspaceId=${workspaceId}`
      return mod[method]!(
        new Request(url, {
          method,
          headers: { ...key.headers, 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        }),
        { params: Promise.resolve({ id: 'wh-1', deliveryId: 'dlv-1' }) },
      )
    }
    const cases: [string, string, string, unknown?][] = [
      ['webhooks:write', 'webhooks/catalog', 'GET'],
      [
        'webhooks:read',
        'webhooks',
        'POST',
        { workspaceId, url: 'https://example.test/hook', events: [] },
      ],
      ['webhooks:write', 'webhooks/[id]/rotate', 'POST', { workspaceId }],
      ['webhooks:write', 'webhooks/[id]/deliveries/[deliveryId]/replay', 'POST', { workspaceId }],
      ['webhooks:read', 'webhooks/inbound', 'POST', { workspaceId, label: 'x', scheme: 'path' }],
      ['webhooks:write', 'webhooks/inbound/[id]/rotate', 'POST', { workspaceId }],
      ['webhooks:write', 'webhooks/inbound/[id]/test', 'POST', { workspaceId }],
    ]
    for (const [scope, path, method, body] of cases) {
      const res = await invoke(scope, path, method, body)
      expect(res.status, `${scope} must not reach ${method} ${path}`).toBe(403)
      expect(await res.json()).toMatchObject({ code: 'capability_missing' })
    }
    for (const path of ['webhooks/[id]', 'webhooks/inbound/[id]']) {
      const res = await invoke('webhooks:write', path, 'DELETE')
      expect(res.status, `DELETE ${path} is not key-reachable`).toBe(403)
      expect(await res.json()).toMatchObject({ code: 'session_required' })
    }
  })
})
