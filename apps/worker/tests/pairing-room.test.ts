import { describe, expect, it } from 'vitest'
import { generatePairingCode, pairingLookupKey } from '@learning-hub/core/device-discovery'
import worker, { PairingRoom, type Env } from '../src/index'
import { resetRateLimits } from '../src/rate-limit'

const T0 = Date.parse('2026-12-01T00:00:00.000Z')

function fakeState() {
  const store = new Map<string, unknown>()
  return {
    state: {
      id: { toString: () => 'do_pair' },
      storage: {
        get: async <T>(key: string) => store.get(key) as T | undefined,
        put: async (key: string, value: unknown) => void store.set(key, structuredClone(value)),
        delete: async (key: string) => store.delete(key),
      },
      blockConcurrencyWhile: async <T>(cb: () => Promise<T>) => cb(),
      acceptWebSocket: () => {},
      getWebSockets: () => [],
    } as unknown as DurableObjectState,
    store,
  }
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

const call = (room: PairingRoom, action: string, body: unknown) =>
  room.fetch(new Request(`http://do/${action}`, { method: 'POST', body: JSON.stringify(body) }))

describe('PairingRoom', () => {
  it('pairs two devices and deletes nothing it still needs', async () => {
    let t = T0
    const { state } = fakeState()
    const room = new PairingRoom(state, { now: () => t })
    const code = generatePairingCode()
    const sessionId = 'session-abcdefghijkl'
    const created = await call(room, 'create', {
      sessionId,
      code,
      device: desk,
      fingerprint: FP_DESK,
    })
    expect(created.status).toBe(201)
    expect(
      (await call(room, 'create', { sessionId, code, device: phone, fingerprint: FP_PHONE }))
        .status,
    ).toBe(409)

    const claimed = await call(room, 'claim', { code, device: phone, fingerprint: FP_PHONE })
    expect(claimed.status).toBe(200)
    expect(((await claimed.json()) as any).peerFingerprint).toBe(FP_DESK)
    expect((await call(room, 'claim', { code, device: phone, fingerprint: FP_PHONE })).status).toBe(
      409,
    )

    expect(
      (await call(room, 'confirm', { deviceId: desk.deviceId, fingerprint: 'fp-wrong-value' }))
        .status,
    ).toBe(409)
    await call(room, 'confirm', { deviceId: desk.deviceId, fingerprint: FP_PHONE })
    const done = await call(room, 'confirm', { deviceId: phone.deviceId, fingerprint: FP_DESK })
    const body = (await done.json()) as any
    expect(body.state).toBe('completed')
    expect(body.result.peer.deviceId).toBe(desk.deviceId)

    const status = await call(room, 'status', { deviceId: desk.deviceId })
    expect(((await status.json()) as any).result.peer.deviceId).toBe(phone.deviceId)
    expect((await call(room, 'status', { deviceId: 'device-other-0009' })).status).toBe(404)
    t += 5 * 60_000 + 1
    expect((await call(room, 'status', { deviceId: desk.deviceId })).status).toBe(404)
  })

  it('expires an unclaimed code, removes it from storage, and gives a wrong code the same answer', async () => {
    let t = T0
    const { state, store } = fakeState()
    const room = new PairingRoom(state, { now: () => t })
    const code = generatePairingCode()
    await call(room, 'create', {
      sessionId: 'session-abcdefghijkl',
      code,
      device: desk,
      fingerprint: FP_DESK,
    })
    const wrong = await call(room, 'claim', {
      code: generatePairingCode(),
      device: phone,
      fingerprint: FP_PHONE,
    })
    expect(wrong.status).toBe(404)
    t += 5 * 60_000 + 1
    const late = await call(room, 'claim', { code, device: phone, fingerprint: FP_PHONE })
    expect(late.status).toBe(404)
    expect(store.size).toBe(0)
  })

  it('lets only the creator cancel', async () => {
    const { state, store } = fakeState()
    const room = new PairingRoom(state, { now: () => T0 })
    const code = generatePairingCode()
    await call(room, 'create', {
      sessionId: 'session-abcdefghijkl',
      code,
      device: desk,
      fingerprint: FP_DESK,
    })
    await call(room, 'claim', { code, device: phone, fingerprint: FP_PHONE })
    expect(
      ((await (await call(room, 'cancel', { deviceId: phone.deviceId })).json()) as any).state,
    ).toBe('claimed')
    expect(
      ((await (await call(room, 'cancel', { deviceId: desk.deviceId })).json()) as any).state,
    ).toBe('cancelled')
    expect(store.size).toBe(0)
  })

  it('rejects an oversized or malformed body', async () => {
    const { state } = fakeState()
    const room = new PairingRoom(state, { now: () => T0 })
    expect((await call(room, 'create', { junk: 'x'.repeat(9000) })).status).toBe(413)
    expect((await call(room, 'create', { junk: 1 })).status).toBe(400)
  })
})

describe('worker routing (inactive groundwork)', () => {
  const post = (env: Env, action: string, body: unknown) =>
    worker.fetch(
      new Request(`https://w.example/api/v1/pairing/${action}`, {
        method: 'POST',
        headers: { 'CF-Connecting-IP': '5.5.5.5' },
        body: JSON.stringify(body),
      }),
      env,
    )

  it('answers 503 unless the flag is "true" and the binding exists', async () => {
    resetRateLimits()
    expect((await post({}, 'create', {})).status).toBe(503)
    expect((await post({ PAIRING_ENABLED: 'true' }, 'create', {})).status).toBe(503)
    const ns = {
      idFromName: () => ({ toString: () => 'x' }),
      get: () => ({ fetch: async () => new Response('{}') }),
    }
    expect(
      (await post({ PAIRING_ROOM: ns as unknown as DurableObjectNamespace }, 'create', {})).status,
    ).toBe(503)
  })

  it('routes create and claim to a room named by the code lookup key', async () => {
    resetRateLimits()
    const rooms = new Map<string, PairingRoom>()
    const ns = {
      idFromName: (name: string) => ({ toString: () => name }),
      get: (id: DurableObjectId) => {
        const name = id.toString()
        if (!rooms.has(name))
          rooms.set(name, new PairingRoom(fakeState().state, { now: () => Date.now() }))
        const room = rooms.get(name)!
        return {
          fetch: (r: Request | string, init?: RequestInit) => room.fetch(new Request(r, init)),
        }
      },
    } as unknown as DurableObjectNamespace
    const env: Env = { PAIRING_ENABLED: 'true', PAIRING_ROOM: ns }

    const created = await post(env, 'create', { device: desk, fingerprint: FP_DESK })
    expect(created.status).toBe(201)
    const made = (await created.json()) as { code: string; key: string }
    expect(made.key).toBe(await pairingLookupKey(made.code))

    const claimed = await post(env, 'claim', {
      code: made.code,
      device: phone,
      fingerprint: FP_PHONE,
    })
    expect(claimed.status).toBe(200)
    const status = await post(env, 'status', { key: made.key, deviceId: desk.deviceId })
    expect(((await status.json()) as any).peer.deviceId).toBe(phone.deviceId)
    expect((await post(env, 'status', { key: 'nothex', deviceId: desk.deviceId })).status).toBe(404)
    expect(
      (await post(env, 'claim', { code: 'nope', device: phone, fingerprint: FP_PHONE })).status,
    ).toBe(404)
  })
})
