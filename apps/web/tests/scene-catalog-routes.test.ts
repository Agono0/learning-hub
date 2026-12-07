/**
 * /api/scenes/order, /api/scenes/slots and /api/ambient/presets against an
 * isolated temp database: the owner session is required, the order routes
 * refuse a stale list, and a preset round-trips through the store.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { createDefaultScene } from '@learning-hub/core/ambient/scene'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-a6-routes-')), 'api.db')

let order: typeof import('@/server/handlers/scenes/order/route')
let slots: typeof import('@/server/handlers/scenes/slots/route')
let presets: typeof import('@/server/handlers/ambient/presets/route')
let presetOne: typeof import('@/server/handlers/ambient/presets/[id]/route')
let dbm: typeof import('@learning-hub/db')
let headers: Record<string, string>

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  order = await import('@/server/handlers/scenes/order/route')
  slots = await import('@/server/handlers/scenes/slots/route')
  presets = await import('@/server/handlers/ambient/presets/route')
  presetOne = await import('@/server/handlers/ambient/presets/[id]/route')
  const { ownerHeaders } = await import('./helpers/principal')
  headers = ownerHeaders()
  dbm.saveScene(createDefaultScene('scene-1', 'Deep work'), { workspaceId: 'local' })
  dbm.saveScene(createDefaultScene('scene-2', 'Reading'), { workspaceId: 'local' })
})

function req(path = '/', init: { method?: string; body?: unknown; auth?: boolean } = {}): Request {
  const h: Record<string, string> = init.auth === false ? {} : { ...headers }
  if (init.body !== undefined) h['content-type'] = 'application/json'
  return new Request(`http://localhost${path}`, {
    method: init.method ?? 'GET',
    headers: h,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
}

describe('scene catalog routes require a principal', () => {
  it('401s without a session', async () => {
    const calls = [
      await order.GET(req('/api/scenes/order', { auth: false })),
      await order.POST(
        req('/api/scenes/order', {
          method: 'POST',
          body: { id: 'scene-1', toIndex: 1 },
          auth: false,
        }),
      ),
      await order.PUT(req('/api/scenes/order', { method: 'PUT', body: { ids: [] }, auth: false })),
      await slots.GET(req('/api/scenes/slots', { auth: false })),
      await slots.PUT(
        req('/api/scenes/slots', {
          method: 'PUT',
          body: { slot: 'day', sceneId: null },
          auth: false,
        }),
      ),
      await presets.GET(req('/api/ambient/presets', { auth: false })),
      await presetOne.DELETE(req('/api/ambient/presets/x', { method: 'DELETE', auth: false }), {
        params: Promise.resolve({ id: 'x' }),
      }),
    ]
    for (const res of calls) expect(res.status).toBe(401)
  })
})

describe('scene order', () => {
  it('returns the catalog order and moves one scene', async () => {
    const before = (await (await order.GET(req('/api/scenes/order'))).json()) as { order: string[] }
    expect(before.order).toContain('scene-1')
    const moved = await order.POST(
      req('/api/scenes/order', { method: 'POST', body: { id: 'scene-2', toIndex: 0 } }),
    )
    expect(moved.status).toBe(200)
    const after = (await moved.json()) as { order: string[] }
    expect(after.order.indexOf('scene-2')).toBeLessThan(after.order.indexOf('scene-1'))
  })

  it('refuses a full order that drops or invents scenes', async () => {
    const short = await order.PUT(
      req('/api/scenes/order', { method: 'PUT', body: { ids: ['scene-1'] } }),
    )
    expect(short.status).toBe(409)
    const unknown = await order.PUT(
      req('/api/scenes/order', { method: 'PUT', body: { ids: ['scene-1', 'ghost'] } }),
    )
    expect(unknown.status).toBe(409)
  })

  it('writes a complete order', async () => {
    const ids = dbm.listScenes().map((row) => row.id)
    const res = await order.PUT(
      req('/api/scenes/order', { method: 'PUT', body: { ids: [...ids].reverse() } }),
    )
    expect(res.status).toBe(200)
    const rows = dbm.listScenes().map((row) => row.id)
    expect(rows).toEqual([...ids].reverse())
  })
})

describe('scene slots', () => {
  it('binds a scene to a part of the day and resolves the current one', async () => {
    const put = await slots.PUT(
      req('/api/scenes/slots', { method: 'PUT', body: { slot: 'night', sceneId: 'scene-1' } }),
    )
    expect(put.status).toBe(200)
    const get = (await (await slots.GET(req('/api/scenes/slots'))).json()) as {
      slots: Record<string, string | null>
    }
    expect(get.slots.night).toBe('scene-1')
  })

  it('404s for a scene that is not installed', async () => {
    const res = await slots.PUT(
      req('/api/scenes/slots', { method: 'PUT', body: { slot: 'day', sceneId: 'ghost' } }),
    )
    expect(res.status).toBe(404)
  })
})

describe('mixer presets', () => {
  const channels = [{ sound: 'rain_ambience', volume: 0.4, on: true, seed: 5 }]

  it('saves, lists, renames and deletes a preset', async () => {
    const created = await presets.POST(
      req('/api/ambient/presets', {
        method: 'POST',
        body: { name: 'Rain room', channels, sceneId: 'scene-1' },
      }),
    )
    expect(created.status).toBe(201)
    const { preset } = (await created.json()) as { preset: { id: string; name: string } }
    const listed = (await (await presets.GET(req('/api/ambient/presets'))).json()) as {
      presets: { id: string }[]
    }
    expect(listed.presets.map((p) => p.id)).toContain(preset.id)
    const renamed = await presetOne.PATCH(
      req(`/api/ambient/presets/${preset.id}`, {
        method: 'PATCH',
        body: { name: 'Rain at night' },
      }),
      { params: Promise.resolve({ id: preset.id }) },
    )
    expect(renamed.status).toBe(200)
    const removed = await presetOne.DELETE(
      req(`/api/ambient/presets/${preset.id}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id: preset.id }) },
    )
    expect(removed.status).toBe(200)
  })

  it('refuses an unknown sound id and an empty mix', async () => {
    const unknown = await presets.POST(
      req('/api/ambient/presets', {
        method: 'POST',
        body: { name: 'X', channels: [{ sound: 'not_a_sound', volume: 0.5, on: true }] },
      }),
    )
    expect(unknown.status).toBe(400)
    const empty = await presets.POST(
      req('/api/ambient/presets', { method: 'POST', body: { name: 'X', channels: [] } }),
    )
    expect(empty.status).toBe(400)
  })
})
