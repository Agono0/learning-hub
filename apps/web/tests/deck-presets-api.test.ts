/**
 * Deck presets (spec 10.101 RSD-001 with DKC-002): the seeded default is listed, a named preset is
 * created from a validated option record, and an impossible option is refused rather than stored.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-presets-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/deck-presets/route')
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/deck-presets/route')
})

const post = (body: unknown) =>
  R.POST(owner.request('/api/deck-presets', { method: 'POST', json: body }))

describe('/api/deck-presets', () => {
  it('lists the seeded default preset first (RSD-001.1)', async () => {
    const res = await R.GET(owner.request('/api/deck-presets', { method: 'GET' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      presets: { id: number; name: string; isDefault: boolean; options: { newCardOrder: string } }[]
    }
    expect(body.presets.length).toBeGreaterThan(0)
    expect(body.presets[0]!.isDefault).toBe(true)
    expect(body.presets[0]!.options.newCardOrder).toBe('added')
  })

  it('creates a named preset from an option record', async () => {
    const res = await post({ name: 'Exam sprint', options: { maxReviewsPerDay: 200 } })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      preset: { name: string; isDefault: boolean; options: { maxReviewsPerDay: number } }
    }
    expect(body.preset.name).toBe('Exam sprint')
    expect(body.preset.isDefault).toBe(false)
    expect(body.preset.options.maxReviewsPerDay).toBe(200)
  })

  it('updates a named preset but keeps the seeded default immutable', async () => {
    const created = await post({ name: 'Editable', options: { siblingHoldDays: 2 } })
    const body = (await created.json()) as { preset: { id: number } }
    const ctx = { params: Promise.resolve({ id: String(body.preset.id) }) }
    const update = await post({
      id: body.preset.id,
      name: 'Edited',
      options: { siblingHoldDays: 3 },
    })
    expect(update.status).toBe(200)
    const updated = (await update.json()) as {
      preset: { name: string; options: { siblingHoldDays: number } }
    }
    expect(updated.preset.name).toBe('Edited')
    expect(updated.preset.options.siblingHoldDays).toBe(3)
    const defaults = (await (
      await R.GET(owner.request('/api/deck-presets', { method: 'GET' }))
    ).json()) as { presets: { id: number; isDefault: boolean }[] }
    const defaultPreset = defaults.presets.find((preset) => preset.isDefault)!
    const immutable = await post({ id: defaultPreset.id, name: 'Changed' })
    expect(immutable.status).toBe(404)
  })

  it('refuses an option outside the allowed range instead of storing it (RSD-001.2)', async () => {
    const res = await post({ name: 'Impossible', options: { siblingHoldDays: 400 } })
    expect(res.status).toBe(400)
  })
})
