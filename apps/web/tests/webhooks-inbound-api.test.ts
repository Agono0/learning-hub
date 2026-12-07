/**
 * Inbound webhook routes (bundle L7c, spec 14.6 WHK-007), driven against a temp SQLite database.
 *
 * Owner routes run with the real owner session and refuse without it. The public
 * /api/hooks/:pathToken route is exercised with no credential: the path token (and, under the
 * `signature` scheme, the HMAC) is the capability. A sender's retry with the same idempotency
 * key produces exactly one `webhook.received` event.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-inbound-api-')), 'hooks.db')

const url = (p: string) => `http://localhost${p}`
const owner = (p: string, init: RequestInit = {}) =>
  new Request(url(p), {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

import { INBOUND_RATE } from '@learning-hub/core/webhooks/inbound'

type Store = typeof import('@learning-hub/db')
type Core = typeof import('@learning-hub/core/webhooks/sign')
type Handlers = {
  inbound: typeof import('@/server/handlers/webhooks/inbound/route')
  inboundId: typeof import('@/server/handlers/webhooks/inbound/[id]/route')
  rotate: typeof import('@/server/handlers/webhooks/inbound/[id]/rotate/route')
  testCall: typeof import('@/server/handlers/webhooks/inbound/[id]/test/route')
  hooks: typeof import('@/server/handlers/hooks/[pathToken]/route')
}

let store: Store
let sign: Core
let H: Handlers
const WS = 'w-inbound'

async function callHook(token: string, init: RequestInit = {}): Promise<Response> {
  return H.hooks.POST(new Request(url(`/api/hooks/${encodeURIComponent(token)}`), init))
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  sign = await import('@learning-hub/core/webhooks/sign')
  H = {
    inbound: await import('@/server/handlers/webhooks/inbound/route'),
    inboundId: await import('@/server/handlers/webhooks/inbound/[id]/route'),
    rotate: await import('@/server/handlers/webhooks/inbound/[id]/rotate/route'),
    testCall: await import('@/server/handlers/webhooks/inbound/[id]/test/route'),
    hooks: await import('@/server/handlers/hooks/[pathToken]/route'),
  }
})

async function createEndpoint(scheme: 'path' | 'signature') {
  const res = await H.inbound.POST(
    owner(url('/api/webhooks/inbound'), {
      method: 'POST',
      ...json({ workspaceId: WS, label: `ep-${scheme}`, scheme }),
    }),
  )
  expect(res.status).toBe(201)
  return (await res.json()) as {
    endpoint: { id: string }
    pathToken: string
    secret: string | null
  }
}

describe('owner routes need the owner session', () => {
  it('list, create, patch, rotate, delete and test all refuse an anonymous caller', async () => {
    const anon = (p: string, init: RequestInit = {}) => new Request(url(p), init)
    const list = await H.inbound.GET(anon(url(`/api/webhooks/inbound?workspaceId=${WS}`)))
    expect(list.status).toBe(401)
    const create = await H.inbound.POST(
      anon(url('/api/webhooks/inbound'), {
        method: 'POST',
        ...json({ workspaceId: WS, label: 'x', scheme: 'path' }),
      }),
    )
    expect(create.status).toBe(401)
    const patch = await H.inboundId.PATCH(
      anon(url('/api/webhooks/inbound/whi_x'), { method: 'PATCH', ...json({ enabled: false }) }),
    )
    expect(patch.status).toBe(401)
    const rot = await H.rotate.POST(
      anon(url('/api/webhooks/inbound/whi_x/rotate'), { method: 'POST', ...json({}) }),
    )
    expect(rot.status).toBe(401)
    const del = await H.inboundId.DELETE(
      anon(url('/api/webhooks/inbound/whi_x'), { method: 'DELETE', ...json({}) }),
    )
    expect(del.status).toBe(401)
    const test = await H.testCall.POST(
      anon(url('/api/webhooks/inbound/whi_x/test'), { method: 'POST', ...json({}) }),
    )
    expect(test.status).toBe(401)
  })

  it('create returns the token once; the list never carries it', async () => {
    const created = await createEndpoint('path')
    expect(created.pathToken).toMatch(/^whin_/)
    const res = await H.inbound.GET(owner(url(`/api/webhooks/inbound?workspaceId=${WS}`)))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { endpoints: unknown[] }
    expect(body.endpoints.length).toBeGreaterThan(0)
    const raw = JSON.stringify(body)
    expect(raw).not.toContain(created.pathToken)
    expect(raw).not.toContain('pathTokenHash')
    expect(raw).not.toContain('secretEnc')
  })
})

describe('POST /api/hooks/:pathToken (path scheme)', () => {
  it('accepts a call, emits one event, and dedupes a retry', async () => {
    const { pathToken } = await createEndpoint('path')
    const body = JSON.stringify({ order: 42 })
    const first = await callHook(pathToken, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': 'order-42' },
      body,
    })
    expect(first.status).toBe(200)
    const ack1 = (await first.json()) as { ok: boolean; duplicate: boolean; eventId: string }
    expect(ack1).toMatchObject({ ok: true, duplicate: false })

    const retry = await callHook(pathToken, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': 'order-42' },
      body,
    })
    const ack2 = (await retry.json()) as { ok: boolean; duplicate: boolean; eventId: string }
    expect(ack2).toMatchObject({ ok: true, duplicate: true, eventId: ack1.eventId })

    const stream = store.webhooksRepo.readEvents(WS, { types: ['webhook.received'], limit: 100 })
    if ('error' in stream) throw new Error('bad cursor')
    const events = stream.events.filter((e) => e.type === 'webhook.received')
    expect(events).toHaveLength(1)
    expect(events[0]!.id).toBe(ack1.eventId)
    const data = events[0]!.data as { endpointId: string; payload: unknown }
    expect(data.payload).toEqual({ order: 42 })
  })

  it('an unknown token is a plain 404', async () => {
    const res = await callHook('whin_nothing', { method: 'POST', ...json({}) })
    expect(res.status).toBe(404)
  })

  it('a malformed body is 400 with a machine code and no stack', async () => {
    const { pathToken } = await createEndpoint('path')
    const res = await callHook(pathToken, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{broken',
    })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { detail?: { code?: string } }
    expect(body.detail?.code).toBe('bad_json')
    expect(JSON.stringify(body)).not.toContain('SyntaxError')
  })

  it('an oversized body is refused before parsing', async () => {
    const { pathToken } = await createEndpoint('path')
    const big = JSON.stringify({ pad: 'x'.repeat(70 * 1024) })
    const res = await callHook(pathToken, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: big,
    })
    expect(res.status).toBe(413)
    const body = (await res.json()) as { detail?: { code?: string } }
    expect(body.detail?.code).toBe('too_large')
  })

  it('a disabled endpoint stops answering, an enabled one returns', async () => {
    const { endpoint, pathToken } = await createEndpoint('path')
    await H.inboundId.PATCH(
      owner(url(`/api/webhooks/inbound/${endpoint.id}`), {
        method: 'PATCH',
        ...json({ workspaceId: WS, enabled: false }),
      }),
    )
    expect((await callHook(pathToken, { method: 'POST', ...json({}) })).status).toBe(404)
    await H.inboundId.PATCH(
      owner(url(`/api/webhooks/inbound/${endpoint.id}`), {
        method: 'PATCH',
        ...json({ workspaceId: WS, enabled: true }),
      }),
    )
    expect((await callHook(pathToken, { method: 'POST', ...json({}) })).status).toBe(200)
  })

  it('rotation kills the old path at once and the new path answers', async () => {
    const { endpoint, pathToken } = await createEndpoint('path')
    const rot = await H.rotate.POST(
      owner(url(`/api/webhooks/inbound/${endpoint.id}/rotate`), {
        method: 'POST',
        ...json({ workspaceId: WS }),
      }),
    )
    expect(rot.status).toBe(200)
    const out = (await rot.json()) as { pathToken: string; senderMustUpdate: boolean }
    expect(out.senderMustUpdate).toBe(true)
    expect((await callHook(pathToken, { method: 'POST', ...json({}) })).status).toBe(404)
    expect((await callHook(out.pathToken, { method: 'POST', ...json({}) })).status).toBe(200)
  })
})

describe('POST /api/hooks/:pathToken (signature scheme)', () => {
  function signed(token: string, secret: string, body: string, ts: number) {
    const signature = sign.signDelivery({
      secret,
      keyId: '',
      body,
      host: 'localhost',
      pathAndQuery: `/api/hooks/${token}`,
      timestamp: ts,
    })
    return {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-lh-ts': String(ts),
        'x-lh-sig': signature,
      },
      body,
    }
  }

  it('a correctly signed call verifies', async () => {
    const { pathToken, secret } = await createEndpoint('signature')
    const body = JSON.stringify({ build: 'green' })
    const res = await callHook(pathToken, signed(pathToken, secret!, body, Date.now()))
    expect(res.status).toBe(200)
  })

  it('an unsigned call and a replayed stale call are refused with codes', async () => {
    const { pathToken, secret } = await createEndpoint('signature')
    const body = JSON.stringify({ build: 'red' })
    const unsigned = await callHook(pathToken, { method: 'POST', ...json({ build: 'red' }) })
    expect(unsigned.status).toBe(401)
    expect(((await unsigned.json()) as { detail?: { code?: string } }).detail?.code).toBe(
      'bad_signature',
    )

    const staleTs = Date.now() - 10 * 60 * 1000
    const stale = await callHook(pathToken, signed(pathToken, secret!, body, staleTs))
    expect(stale.status).toBe(401)
    expect(((await stale.json()) as { detail?: { code?: string } }).detail?.code).toBe('stale')
  })
})

describe('the test call button', () => {
  it('emits a marked event without touching the ledger', async () => {
    const { endpoint } = await createEndpoint('path')
    const res = await H.testCall.POST(
      owner(url(`/api/webhooks/inbound/${endpoint.id}/test`), {
        method: 'POST',
        ...json({ workspaceId: WS }),
      }),
    )
    expect(res.status).toBe(200)
    const stream = store.webhooksRepo.readEvents(WS, { types: ['webhook.received'], limit: 100 })
    if ('error' in stream) throw new Error('bad cursor')
    const marked = stream.events.filter(
      (e) => (e.data as { payload?: { test?: boolean } }).payload?.test === true,
    )
    expect(marked.length).toBeGreaterThan(0)
  })

  it('answers with the delivery counts, so a failed delivery is not the same answer as a good one', async () => {
    // The button's whole job is to say whether the delivery happened. `publishEvent` returns
    // `delivered`, `failed` and `disabled` (packages/db/src/webhook-delivery.ts:118) and the route
    // used to answer `{ ok, eventId }` only, so a failed delivery and a reached endpoint looked
    // identical (#5049).
    const { endpoint } = await createEndpoint('path')
    const res = await H.testCall.POST(
      owner(url(`/api/webhooks/inbound/${endpoint.id}/test`), {
        method: 'POST',
        ...json({ workspaceId: WS }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      eventId: string
      delivered: number
      failed: number
      disabled: string[]
    }
    expect(body.ok).toBe(true)
    expect(typeof body.delivered).toBe('number')
    expect(typeof body.failed).toBe('number')
    expect(Array.isArray(body.disabled)).toBe(true)
  })
})

describe('the flood control counts the caller, not the token the caller chose', () => {
  it('two path tokens from one client share one window when the install knows the client', async () => {
    // The path token is the caller's own string, so a key made of it is a key the caller can rotate.
    // Where the install sits behind a trusted proxy the window is counted per client address
    // instead, so rotating the token no longer buys a fresh allowance.
    const previous = process.env.LH_TRUSTED_PROXIES
    process.env.LH_TRUSTED_PROXIES = '10.0.0.1'
    try {
      const oneClient = { headers: { 'x-forwarded-for': '203.0.113.9' } }
      for (let i = 0; i < INBOUND_RATE.perTokenPerMinute; i += 1) {
        expect((await callHook('rotating-token-one', oneClient)).status).toBe(404)
      }
      // A different token, same client: the allowance is spent, because the key is the client.
      expect((await callHook('rotating-token-two', oneClient)).status).toBe(429)
      // A different client is untouched, because the key is not the process.
      const otherClient = { headers: { 'x-forwarded-for': '198.51.100.7' } }
      expect((await callHook('rotating-token-two', otherClient)).status).toBe(404)
    } finally {
      if (previous === undefined) delete process.env.LH_TRUSTED_PROXIES
      else process.env.LH_TRUSTED_PROXIES = previous
    }
  })
})
