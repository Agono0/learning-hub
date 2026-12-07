/**
 * A key is refused on the six routes that used to inline the rule.
 *
 * `requireSessionOnly` has held the rule since the api-keys work: a key answers 403
 * `session_required`, because the row is the caller's own and a key is not a person. Six routes
 * wrote the branch out by hand instead, and two of them said only "Not allowed" - so the same fact
 * read differently depending on which route you hit, and a change to the rule had six places to
 * miss.
 *
 * Each route is driven with a key that holds the scope each one asks for (`page:write` for the
 * content capability, `webhooks:write` for the webhook routes), so the only thing left that can
 * refuse it is the session rule itself.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-session-only-')), 'test.db')

const ORIGIN = 'http://localhost:3000'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

let owner: TestOwner
let key: RestrictedKey

const request = (path: string, method: string) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: {
      host: 'localhost:3000',
      origin: ORIGIN,
      'content-type': 'application/json',
      ...key.headers,
    },
    body: method === 'GET' ? undefined : JSON.stringify({}),
  })

const ctx = (id = '1') => ({ params: Promise.resolve({ id }) })

const refusal = async (res: Response) => {
  const body = (await res.json().catch(() => ({}))) as { code?: string; error?: string }
  return { status: res.status, code: body.code, message: body.error }
}

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:write', 'webhooks:write'], label: 'content and webhook scopes' })
})

describe('a key on a route whose row is the caller\u2019s own', () => {
  it('is refused on POST /api/auth/pair-device, and told why', async () => {
    const route = (await import('@/server/handlers/auth/pair-device/route')) as unknown as {
      POST: Handler
    }
    const r = await refusal(await route.POST(request('/api/auth/pair-device', 'POST')))
    expect(r.status).toBe(403)
    expect(r.code).toBe('session_required')
    // This route used to answer a bare "Not allowed".
    expect(r.message).toBe('Pairing a device is not a key action. Use a signed-in session.')
  })

  it('is refused on POST /api/nearby/session', async () => {
    const route = (await import('@/server/handlers/nearby/session/route')) as unknown as {
      POST: Handler
    }
    const r = await refusal(await route.POST(request('/api/nearby/session', 'POST')))
    expect(r.status).toBe(403)
    expect(r.code).toBe('session_required')
  })

  it('is refused on POST /api/nearby/history', async () => {
    const route = (await import('@/server/handlers/nearby/history/route')) as unknown as {
      POST: Handler
    }
    const r = await refusal(await route.POST(request('/api/nearby/history', 'POST')))
    expect(r.status).toBe(403)
    expect(r.code).toBe('session_required')
  })

  it('is refused on POST /api/nearby/pairing', async () => {
    const route = (await import('@/server/handlers/nearby/pairing/route')) as unknown as {
      POST: Handler
    }
    const r = await refusal(await route.POST(request('/api/nearby/pairing', 'POST')))
    expect(r.status).toBe(403)
    expect(r.code).toBe('session_required')
  })

  it('is refused on DELETE /api/webhooks/:id', async () => {
    const route = (await import('@/server/handlers/webhooks/[id]/route')) as unknown as {
      DELETE: Handler
    }
    const r = await refusal(await route.DELETE(request('/api/webhooks/1?workspaceId=w', 'DELETE'), ctx()))
    expect(r.status).toBe(403)
    expect(r.code).toBe('session_required')
  })

  it('is refused on DELETE /api/webhooks/inbound/:id', async () => {
    const route = (await import('@/server/handlers/webhooks/inbound/[id]/route')) as unknown as {
      DELETE: Handler
    }
    const r = await refusal(
      await route.DELETE(request('/api/webhooks/inbound/1', 'DELETE'), ctx()),
    )
    expect(r.status).toBe(403)
    expect(r.code).toBe('session_required')
  })
})
