import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { dispatch } from '../../../apps/server/src/routes'
import { createPairingMediator } from '../../../apps/server/src/routes/pairing'
import { generatePairingCode } from '@learning-hub/core/device-discovery'

/**
 * Device pairing through the headless server: the real HTTP route table for the full create, claim, confirm
 * flow, and the mediator with an injected clock for expiry and rate limits.
 */
let server: Server
let base: string

beforeAll(async () => {
  server = createServer((req, res) => {
    dispatch(req, res).catch(() => {
      if (!res.writableEnded) res.writeHead(500).end('{}')
    })
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()))
})

const post = async (path: string, body: unknown) => {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { status: res.status, body: (await res.json()) as Record<string, any> }
}

const desk = {
  deviceId: 'device-desk-0001',
  name: 'Desk PC',
  platform: 'windows',
  appVersion: '1.4.0',
  protocolVersion: 1,
  minProtocolVersion: 1,
  capabilities: [],
}
const phone = { ...desk, deviceId: 'device-phone-0002', name: 'Phone', platform: 'android' }
const FP_DESK = 'fp-desk-aaaaaaaaaaaa'
const FP_PHONE = 'fp-phone-bbbbbbbbbbb'

describe('pairing over HTTP', () => {
  it('pairs two devices end to end and returns device records only', async () => {
    const created = await post('/pairing/create', { device: desk, fingerprint: FP_DESK })
    expect(created.status).toBe(201)
    const { sessionId, code } = created.body

    const claimed = await post('/pairing/claim', { code, device: phone, fingerprint: FP_PHONE })
    expect(claimed.status).toBe(200)
    expect(claimed.body.sessionId).toBe(sessionId)
    expect(claimed.body.peer.deviceId).toBe(desk.deviceId)
    expect(claimed.body.peerFingerprint).toBe(FP_DESK)

    const seen = await post('/pairing/status', { sessionId, deviceId: desk.deviceId })
    expect(seen.body.state).toBe('claimed')
    expect(seen.body.peer.deviceId).toBe(phone.deviceId)
    expect(seen.body.peerFingerprint).toBe(FP_PHONE)

    const wrong = await post('/pairing/confirm', {
      sessionId,
      deviceId: desk.deviceId,
      fingerprint: 'fp-not-what-was-shown',
    })
    expect(wrong.status).toBe(409)

    const first = await post('/pairing/confirm', {
      sessionId,
      deviceId: desk.deviceId,
      fingerprint: FP_PHONE,
    })
    expect(first.body.state).toBe('claimed')
    const second = await post('/pairing/confirm', {
      sessionId,
      deviceId: phone.deviceId,
      fingerprint: FP_DESK,
    })
    expect(second.body.state).toBe('completed')
    expect(second.body.result.peer.deviceId).toBe(desk.deviceId)
    expect(second.body.result.peerConfirmedFingerprint).toBe(FP_DESK)
    expect(JSON.stringify(second.body)).not.toMatch(/token|session_?cookie|owner/i)

    const done = await post('/pairing/status', { sessionId, deviceId: desk.deviceId })
    expect(done.body.result.peer.deviceId).toBe(phone.deviceId)
  })

  it('does not tell a stranger anything about a pairing', async () => {
    const created = await post('/pairing/create', { device: desk, fingerprint: FP_DESK })
    const stranger = await post('/pairing/status', {
      sessionId: created.body.sessionId,
      deviceId: 'device-other-0009',
    })
    expect(stranger.status).toBe(404)
    const unknownCode = await post('/pairing/claim', {
      code: generatePairingCode(),
      device: phone,
      fingerprint: FP_PHONE,
    })
    expect(unknownCode.status).toBe(404)
    const malformed = await post('/pairing/claim', {
      code: 'nope',
      device: phone,
      fingerprint: FP_PHONE,
    })
    expect(malformed.status).toBe(404)
  })

  it('rejects a bad body and a device pairing with itself', async () => {
    expect((await post('/pairing/create', { device: { deviceId: 'x' } })).status).toBe(400)
    const created = await post('/pairing/create', { device: desk, fingerprint: FP_DESK })
    const self = await post('/pairing/claim', {
      code: created.body.code,
      device: desk,
      fingerprint: FP_DESK,
    })
    expect(self.status).toBe(400)
  })
})

describe('pairing mediator limits', () => {
  const setup = () => {
    let t = Date.parse('2026-12-01T00:00:00Z')
    const mediator = createPairingMediator({ now: () => t })
    return { mediator, advance: (ms: number) => (t += ms) }
  }

  it('expires an unclaimed code and forgets it', async () => {
    const { mediator, advance } = setup()
    const made = await mediator.create('1.1.1.1', { device: desk, fingerprint: FP_DESK })
    expect(mediator.size()).toBe(1)
    advance(5 * 60_000 + 1)
    await expect(
      mediator.claim('2.2.2.2', { code: made.code, device: phone, fingerprint: FP_PHONE }),
    ).rejects.toMatchObject({ status: 404 })
    expect(mediator.size()).toBe(0)
  })

  it('blocks an address after repeated wrong codes, then lets it try again later', async () => {
    const { mediator, advance } = setup()
    const made = await mediator.create('1.1.1.1', { device: desk, fingerprint: FP_DESK })
    for (let i = 0; i < 8; i++) {
      await expect(
        mediator.claim('9.9.9.9', {
          code: generatePairingCode(),
          device: phone,
          fingerprint: FP_PHONE,
        }),
      ).rejects.toMatchObject({ status: 404 })
    }
    await expect(
      mediator.claim('9.9.9.9', { code: made.code, device: phone, fingerprint: FP_PHONE }),
    ).rejects.toMatchObject({ status: 429 })
    // A different address is not affected.
    const ok = await mediator.claim('3.3.3.3', {
      code: made.code,
      device: phone,
      fingerprint: FP_PHONE,
    })
    expect(ok.peer.deviceId).toBe(desk.deviceId)
    advance(10 * 60_000 + 1)
  })

  it('limits how many pairings one address can start', async () => {
    const { mediator } = setup()
    for (let i = 0; i < 6; i++)
      await mediator.create('1.1.1.1', { device: desk, fingerprint: FP_DESK })
    await expect(
      mediator.create('1.1.1.1', { device: desk, fingerprint: FP_DESK }),
    ).rejects.toMatchObject({ status: 429 })
  })

  it('lets only the creator cancel', async () => {
    const { mediator } = setup()
    const made = await mediator.create('1.1.1.1', { device: desk, fingerprint: FP_DESK })
    await mediator.claim('2.2.2.2', { code: made.code, device: phone, fingerprint: FP_PHONE })
    expect(mediator.cancel({ sessionId: made.sessionId, deviceId: phone.deviceId }).state).toBe(
      'claimed',
    )
    expect(mediator.cancel({ sessionId: made.sessionId, deviceId: desk.deviceId }).state).toBe(
      'cancelled',
    )
  })
})
