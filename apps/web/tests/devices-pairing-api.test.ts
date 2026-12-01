/** GET/POST /api/devices/pairing against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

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
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify(body),
    }),
  )
const list = async (query = '') => {
  const res = await H.get(
    new Request(`http://localhost/api/devices/pairing${query}`, { headers: ownerHeaders() }),
  )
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

describe('who may use the pairing routes', () => {
  const body = JSON.stringify({ action: 'revoke', deviceId: 'device-nobody-0001' })
  const asSession = (token: string, method: 'GET' | 'POST') =>
    new Request('http://localhost/api/devices/pairing', {
      method,
      headers: {
        cookie: `lh_session=${encodeURIComponent(token)}`,
        host: 'localhost',
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
      },
      body: method === 'POST' ? body : undefined,
    })

  it('answers 401 with no credential, for a read and a write, and changes nothing', async () => {
    const before = (await list()).devices.length
    const read = await H.get(new Request('http://localhost/api/devices/pairing'))
    const write = await H.post(
      new Request('http://localhost/api/devices/pairing', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'pair',
          device: descriptor,
          fingerprint: 'fp-no-credential-1',
        }),
      }),
    )
    expect(read.status).toBe(401)
    expect(write.status).toBe(401)
    expect((await list()).devices.length).toBe(before)
  })

  it('answers 403 for a valid session that belongs to someone other than the owner', async () => {
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'foreign',
    })
    expect((await H.get(asSession(foreign.token, 'GET'))).status).toBe(403)
    expect((await H.post(asSession(foreign.token, 'POST'))).status).toBe(403)
  })

  it('lets the owner session through (owner scope holds every capability)', async () => {
    const res = await H.get(
      new Request('http://localhost/api/devices/pairing', { headers: ownerHeaders() }),
    )
    expect(res.status).toBe(200)
  })
})
