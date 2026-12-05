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
      const url = `http://localhost:3000/api/${path.replace('[id]', 'wh-1')}?workspaceId=ws-1`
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
})
