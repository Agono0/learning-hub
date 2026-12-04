/**
 * /api/settings/sync (SET-2): a device stores its writes, another device reads them, a stale write
 * and a device-scope write are refused by name, and a bad body is a 400.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'setsync-')), 'db.sqlite')

let sync: typeof import('@/server/handlers/settings/sync/route')
const defs = [...SETTINGS_REGISTRY.values()]
const account = defs.find((d) => d.scope !== 'device' && typeof d.default === 'boolean')!
const device = defs.find((d) => d.scope === 'device')!

const post = (body: unknown) =>
  sync.POST(
    new Request('http://localhost/api/settings/sync', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
const get = (query: string) =>
  sync.GET(new Request(`http://localhost/api/settings/sync?${query}`, { headers: ownerHeaders() }))

beforeAll(async () => {
  sync = await import('@/server/handlers/settings/sync/route')
})

it('stores one device write and hands it to the other device only', async () => {
  const at = Date.now() - 1000
  const res = await post({
    device: 'phone',
    writes: [{ key: account.id, value: JSON.stringify(true), at }],
  })
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.accepted).toEqual([account.id])
  expect(body.writes).toEqual([])

  const laptop = await (await get('device=laptop&since=0')).json()
  expect(laptop.writes).toEqual([
    { device: 'phone', key: account.id, value: JSON.stringify(true), at },
  ])
  expect(typeof laptop.now).toBe('number')

  const phone = await (await get('device=phone&since=0')).json()
  expect(phone.writes).toEqual([])
  const later = await (await get(`device=laptop&since=${at}`)).json()
  expect(later.writes).toEqual([])
})

it('refuses a device-scope setting, an unknown id, a bad value and a stale write by name', async () => {
  const res = await post({
    device: 'laptop',
    writes: [
      { key: device.id, value: JSON.stringify(device.default), at: Date.now() },
      { key: 'no.such.setting', value: '1', at: Date.now() },
      { key: account.id, value: '"text"', at: Date.now() },
    ],
  })
  const body = await res.json()
  expect(body.accepted).toEqual([])
  expect(body.refused.map((r: { reason: string }) => r.reason).sort()).toEqual([
    'device-scope',
    'invalid-value',
    'unknown',
  ])
  const stale = await (
    await post({
      device: 'laptop',
      writes: [{ key: account.id, value: JSON.stringify(false), at: 5 }],
    })
  ).json()
  expect(stale.refused).toEqual([{ key: account.id, reason: 'older' }])
})

it('lets a newer write from the other device win and reports the conflict', async () => {
  const body = await (
    await post({
      device: 'laptop',
      since: 0,
      writes: [{ key: account.id, value: JSON.stringify(false), at: Date.now() }],
    })
  ).json()
  expect(body.accepted).toEqual([account.id])
  expect(body.conflicts).toEqual([account.id])
  const phone = await (await get('device=phone&since=0')).json()
  expect(phone.writes[0].value).toBe(JSON.stringify(false))
})

it('answers 400 for a body that is not the shape and for a missing device', async () => {
  expect((await post({ device: 'x', writes: [{ key: account.id }] })).status).toBe(400)
  expect((await post({ writes: [] })).status).toBe(400)
  expect((await get('since=0')).status).toBe(400)
})

it('refuses a request without credentials', async () => {
  const res = await sync.GET(new Request('http://localhost/api/settings/sync?device=a&since=0'))
  expect([401, 403]).toContain(res.status)
})
