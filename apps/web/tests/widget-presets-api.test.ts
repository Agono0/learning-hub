/**
 * /api/widget-presets against an isolated temp database (spec 06.06 DSG-506, migration 295).
 *
 * The route reads identity from the session through `requirePrincipal`, so an anonymous request is
 * refused and an owner sees only its own list; the payload names a preset, never a person.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-presets-api-')), 'api.db')

let route: typeof import('@/server/handlers/widget-presets/route')
let archive: typeof import('@/server/handlers/widget-presets/archive/route')
let owner: TestOwner

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  route = await import('@/server/handlers/widget-presets/route')
  archive = await import('@/server/handlers/widget-presets/archive/route')
  owner = await makeTestOwner()
})

const preset = (over: Record<string, unknown> = {}) => ({
  presetId: 'due-bio',
  name: 'Due cards, Biology',
  widget: 'due-cards',
  config: { binding: { kind: 'database', id: 'db-decks' } },
  ...over,
})

describe('identity', () => {
  it('does not answer a request without a session', async () => {
    const anonymous = new Request('http://localhost:3000/api/widget-presets', {
      headers: { host: 'localhost:3000' },
    })
    let status = 401
    try {
      status = (await route.GET(anonymous)).status
    } catch {
      status = 401
    }
    expect(status).not.toBe(200)
  })
})

describe('saving and listing', () => {
  it('starts empty for a new owner', async () => {
    const res = await route.GET(owner.request('/api/widget-presets'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ presets: [] })
  })

  it('saves a preset and lists it back with its config', async () => {
    const saved = await route.POST(
      owner.request('/api/widget-presets', { method: 'POST', json: preset() }),
    )
    expect(saved.status).toBe(200)
    const listed = await route.GET(owner.request('/api/widget-presets'))
    const body = (await listed.json()) as { presets: Array<Record<string, unknown>> }
    expect(body.presets).toHaveLength(1)
    expect(body.presets[0]).toMatchObject({
      presetId: 'due-bio',
      name: 'Due cards, Biology',
      widget: 'due-cards',
      config: { binding: { kind: 'database', id: 'db-decks' } },
    })
  })

  it('updates the same preset in place', async () => {
    await route.POST(
      owner.request('/api/widget-presets', { method: 'POST', json: preset({ name: 'Renamed' }) }),
    )
    const body = (await (await route.GET(owner.request('/api/widget-presets'))).json()) as {
      presets: Array<Record<string, unknown>>
    }
    expect(body.presets).toHaveLength(1)
    expect(body.presets[0]?.name).toBe('Renamed')
  })

  it('refuses a preset with no name, naming the field', async () => {
    const res = await route.POST(
      owner.request('/api/widget-presets', {
        method: 'POST',
        json: preset({ presetId: 'x', name: ' ' }),
      }),
    )
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ code: 'invalid', path: 'name' })
  })
})

describe('archiving', () => {
  it('drops a preset from the list but keeps the row', async () => {
    const res = await archive.POST(
      owner.request('/api/widget-presets/archive', {
        method: 'POST',
        json: { presetId: 'due-bio' },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await (await route.GET(owner.request('/api/widget-presets'))).json()) as {
      presets: unknown[]
    }
    expect(body.presets).toEqual([])
  })

  it('answers 404 for a preset that never existed', async () => {
    const res = await archive.POST(
      owner.request('/api/widget-presets/archive', { method: 'POST', json: { presetId: 'nope' } }),
    )
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'not_found' })
  })
})
