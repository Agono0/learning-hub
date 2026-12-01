/** POST /api/devices/pairing/relay with an injected outbound fetch and an isolated database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-relay-')), 'api.db')

let relay: typeof import('@/server/handlers/devices/pairing/relay/route').POST
let net: typeof import('@/server/net')
let db: typeof import('@learning-hub/db')
const calls: { url: string; body: Record<string, unknown> }[] = []

beforeAll(async () => {
  relay = (await import('@/server/handlers/devices/pairing/relay/route')).POST
  net = await import('@/server/net')
  db = await import('@learning-hub/db')
  net.setRemoteFetch(async (url, init) => {
    calls.push({ url, body: JSON.parse(String(init?.body)) })
    if (url.endsWith('/claim')) return Response.json({ error: 'nope' }, { status: 404 })
    return Response.json({ sessionId: 's'.repeat(22), code: 'ABCD2345', expiresAtMs: 1 })
  })
})

const post = (body: unknown) =>
  relay(
    new Request('http://localhost/api/devices/pairing/relay', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
const device = { deviceId: 'device-laptop-0001', name: 'Laptop', platform: 'web' }

describe('pairing relay', () => {
  it('refuses to start without a device key and sends nothing', async () => {
    const res = await post({ action: 'create', mediatorUrl: 'http://med.test/pairing', device })
    expect(res.status).toBe(409)
    expect(calls).toHaveLength(0)
  })

  it('sends the fingerprint, never the key, and returns the local fingerprint', async () => {
    db.updateOnlineIdentity({ pubKey: 'test-public-key-material-0001' })
    const res = await post({ action: 'create', mediatorUrl: 'http://med.test/pairing/', device })
    const json = (await res.json()) as { ok: boolean; selfFingerprint: string; code: string }
    expect(json.ok).toBe(true)
    expect(calls[0]!.url).toBe('http://med.test/pairing/create')
    expect(JSON.stringify(calls[0]!.body)).not.toContain('test-public-key-material-0001')
    expect(calls[0]!.body.fingerprint).toBe(json.selfFingerprint)
  })

  it('passes a mediator 404 through and rejects non-http urls', async () => {
    const miss = await post({
      action: 'claim',
      mediatorUrl: 'http://med.test/pairing',
      device,
      code: 'WRONG123',
    })
    expect(miss.status).toBe(404)
    const bad = await post({
      action: 'cancel',
      mediatorUrl: 'file:///etc/passwd',
      sessionId: 's'.repeat(22),
      deviceId: device.deviceId,
    })
    expect(bad.status).toBe(400)
  })
})
