/** POST /api/devices/pairing/relay with an injected outbound fetch and an isolated database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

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
    if (url.includes('redirect.test'))
      return new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/' } })
    if (url.includes('huge.test'))
      return new Response('{"state":"' + 'x'.repeat(40_000) + '"}', {
        headers: { 'content-type': 'application/json' },
      })
    if (url.includes('extra.test'))
      return Response.json(
        { state: 'open', secret: 'leak', peer: null },
        { headers: { 'set-cookie': 'a=b' } },
      )
    return Response.json({ sessionId: 's'.repeat(22), code: 'ABCD2345', expiresAtMs: 1 })
  })
})

const post = (body: unknown) =>
  relay(
    new Request('http://localhost/api/devices/pairing/relay', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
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

  const status = {
    action: 'status',
    sessionId: 's'.repeat(22),
    deviceId: device.deviceId,
  }

  it('refuses blocked, credentialed and non-http mediator addresses without calling out', async () => {
    const before = calls.length
    for (const mediatorUrl of [
      'http://169.254.169.254/pairing',
      'http://[fd00:ec2::254]/pairing',
      'http://metadata.google.internal/pairing',
      'http://u:p@med.test/pairing',
      'http://med.test/pairing?x=1',
      'file:///etc/passwd',
    ]) {
      const res = await post({ ...status, mediatorUrl })
      expect(res.status, mediatorUrl).toBe(400)
    }
    expect(calls.length).toBe(before)
  })

  it('does not follow redirects', async () => {
    const res = await post({ ...status, mediatorUrl: 'http://redirect.test/pairing' })
    expect(res.status).toBe(502)
    expect(calls.filter((c) => c.url.includes('169.254'))).toHaveLength(0)
  })

  it('refuses an oversized reply', async () => {
    const res = await post({ ...status, mediatorUrl: 'http://huge.test/pairing' })
    expect(res.status).toBe(502)
  })

  it('returns only documented fields and no upstream headers', async () => {
    const res = await post({ ...status, mediatorUrl: 'http://extra.test/pairing' })
    const json = (await res.json()) as Record<string, unknown>
    expect(json.state).toBe('open')
    expect(json.secret).toBeUndefined()
    expect(res.headers.get('set-cookie')).toBeNull()
  })

  it('only appends the documented actions', async () => {
    const res = await post({ ...status, action: 'admin', mediatorUrl: 'http://med.test/pairing' })
    expect(res.status).toBe(400)
  })

  it('answers 401 with no credential and 403 for a foreign session, before any outbound call', async () => {
    const before = calls.length
    const payload = JSON.stringify({
      action: 'status',
      mediatorUrl: 'http://med.test/pairing',
      sessionId: 's'.repeat(22),
      deviceId: device.deviceId,
    })
    const anonymous = await relay(
      new Request('http://localhost/api/devices/pairing/relay', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload,
      }),
    )
    expect(anonymous.status).toBe(401)
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'foreign',
    })
    const refused = await relay(
      new Request('http://localhost/api/devices/pairing/relay', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
        body: payload,
      }),
    )
    expect(refused.status).toBe(403)
    expect(calls.length).toBe(before)
  })

  it('refuses a cross-site write that carries the owner cookie', async () => {
    const res = await relay(
      new Request('http://localhost/api/devices/pairing/relay', {
        method: 'POST',
        headers: {
          ...ownerHeaders(),
          'sec-fetch-site': 'cross-site',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          action: 'status',
          mediatorUrl: 'http://med.test/pairing',
          sessionId: 's'.repeat(22),
          deviceId: device.deviceId,
        }),
      }),
    )
    expect(res.status).toBe(403)
  })
})
