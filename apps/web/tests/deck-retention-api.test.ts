/**
 * PATCH /api/decks/:id desired retention (spec 02 SCH-003.1): 0.70 to 0.97 accepted as typed, the
 * ends carry a workload warning, a value outside is refused (400, no clamp), null inherits, and the
 * answer says where the effective value comes from.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-ret-')), 't.db')

let R: typeof import('@/server/handlers/decks/[id]/route')
let owner: TestOwner
let deckId: number

const patch = (json: unknown) =>
  R.PATCH(owner.request(`/api/decks/${deckId}`, { method: 'PATCH', json }), {
    params: Promise.resolve({ id: String(deckId) }),
  })

type Body = {
  error?: string
  deck?: { desiredRetention: number | null }
  retention?: { value: number; source: string; invalidDeckValue: boolean }
  retentionWarning?: string | null
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost:3000' })
  R = await import('@/server/handlers/decks/[id]/route')
  deckId = getDb().insert(decks).values({ name: 'Retention drill' }).returning().all()[0]!.id
})

describe('PATCH /api/decks/:id desiredRetention', () => {
  it('stores a value as typed to three places and reports it as the deck value', async () => {
    const res = await patch({ desiredRetention: 0.9049 })
    expect(res.status).toBe(200)
    const body = (await res.json()) as Body
    expect(body.deck?.desiredRetention).toBe(0.905)
    expect(body.retention).toEqual({ value: 0.905, source: 'deck', invalidDeckValue: false })
    expect(body.retentionWarning).toBeNull()
  })

  it('warns at either end of the range', async () => {
    expect(
      ((await (await patch({ desiredRetention: 0.97 })).json()) as Body).retentionWarning,
    ).toBe('high-end-of-range')
    expect(((await (await patch({ desiredRetention: 0.7 })).json()) as Body).retentionWarning).toBe(
      'low-end-of-range',
    )
  })

  it('refuses a value outside the range and keeps the stored one', async () => {
    await patch({ desiredRetention: 0.85 })
    for (const v of [0.5, 0.99, 1.2]) {
      const res = await patch({ desiredRetention: v })
      expect(res.status).toBe(400)
      expect(((await res.json()) as Body).error).toBe('out-of-range')
    }
    const kept = (await (await patch({ name: 'Retention drill' })).json()) as Body
    expect(kept.deck?.desiredRetention).toBe(0.85)
  })

  it('null inherits the global setting or the default', async () => {
    const body = (await (await patch({ desiredRetention: null })).json()) as Body
    expect(body.deck?.desiredRetention).toBeNull()
    expect(body.retention?.source).toMatch(/global|default/)
  })
})
