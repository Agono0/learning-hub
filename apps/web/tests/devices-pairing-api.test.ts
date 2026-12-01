/** GET/POST /api/devices/pairing against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-devices-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/devices/pairing/route').GET
  post: typeof import('@/server/handlers/devices/pairing/route').POST
}

beforeAll(async () => {
  const route = await import('@/server/handlers/devices/pairing/route')
  H = { get: route.GET, post: route.POST }
})

const post = (body: unknown) =>
  H.post(
    new Request('http://localhost/api/devices/pairing', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
const list = async (query = '') => {
  const res = await H.get(new Request(`http://localhost/api/devices/pairing${query}`))
  return (await res.json()) as { devices: { deviceId: string; name: string }[] }
}

const descriptor = {
  deviceId: 'device-tablet-0001',
  name: '  Tablet\u202e  ',
  platform: 'android',
  appVersion: '1.4.0',
  protocolVersion: 1,
  minProtocolVersion: 1,
  capabilities: [],
}

describe('/api/devices/pairing', () => {
  it('starts empty', async () => {
    expect((await list()).devices).toEqual([])
  })

  it('stores a confirmed pairing with a cleaned name, then is idempotent', async () => {
    const first = await post({
      action: 'pair',
      device: descriptor,
      fingerprint: 'fp-aaaaaaaaaaaaaaaa',
    })
    expect(first.status).toBe(201)
    const again = await post({
      action: 'pair',
      device: descriptor,
      fingerprint: 'fp-aaaaaaaaaaaaaaaa',
    })
    expect(again.status).toBe(200)
    const { devices } = await list()
    expect(devices).toHaveLength(1)
    expect(devices[0]?.name).toBe('Tablet')
  })

  it('refuses the same device id with a different key', async () => {
    const res = await post({
      action: 'pair',
      device: descriptor,
      fingerprint: 'fp-bbbbbbbbbbbbbbbb',
    })
    expect(res.status).toBe(409)
  })

  it('rejects an invalid descriptor', async () => {
    const res = await post({
      action: 'pair',
      device: { ...descriptor, deviceId: 'bad id!' },
      fingerprint: 'fp-aaaaaaaaaaaaaaaa',
    })
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('revokes, 404s a second revoke, and hides it from the default list', async () => {
    expect((await post({ action: 'revoke', deviceId: descriptor.deviceId })).status).toBe(200)
    expect((await post({ action: 'revoke', deviceId: descriptor.deviceId })).status).toBe(404)
    expect((await list()).devices).toEqual([])
    expect((await list('?revoked=1')).devices).toHaveLength(1)
  })
})
