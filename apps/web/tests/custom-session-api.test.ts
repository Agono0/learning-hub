/**
 * The custom session builder's count (spec 10.107 CSM-001): the count is stated before the session
 * starts, suspended cards stay out unless asked, a tag source is scoped, and an empty source says so.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-custom-session-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/sessions/custom/route')
let owner: TestOwner
let deckId: number

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/sessions/custom/route')
  const db = getDb()
  deckId = db.insert(decks).values({ name: 'Biology' }).returning().all()[0]!.id
  const add = (over: Record<string, unknown> = {}) =>
    db
      .insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: '2026-01-01T00:00:00.000Z',
        state: 2,
        content: { basic: { front: 'q', back: 'a' } } as never,
        ...over,
      })
      .run()
  add({ tags: ['biology'] })
  add({ tags: ['biology'] })
  add({ tags: ['biology'], suspended: true })
})

const preview = (body: unknown) =>
  R.POST(owner.request('/api/sessions/custom', { method: 'POST', json: body }))

describe('POST /api/sessions/custom', () => {
  it('states the count before the session starts (CSM-001.1)', async () => {
    const res = await preview({ state: 'due', order: 'scheduled', size: 50 })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { count: number; cardIds: number[] }
    expect(body.count).toBe(2)
    expect(body.cardIds).toHaveLength(2)
  })

  it('keeps suspended cards out unless asked (CSM-001.2)', async () => {
    const quiet = (await (
      await preview({ state: 'all', order: 'scheduled', size: 50 })
    ).json()) as {
      count: number
    }
    const asked = (await (
      await preview({ state: 'all', order: 'scheduled', size: 50, includeSuspended: true })
    ).json()) as { count: number }
    expect(quiet.count).toBe(2)
    expect(asked.count).toBe(3)
  })

  it('scopes a tag source and says so when nothing matches (CSM-001.4)', async () => {
    const tagged = (await (
      await preview({ state: 'all', order: 'scheduled', size: 50, tags: ['biology'] })
    ).json()) as { count: number }
    expect(tagged.count).toBe(2)
    const empty = (await (
      await preview({ state: 'all', order: 'scheduled', size: 50, tags: ['chemistry'] })
    ).json()) as { count: number; opensEmpty: boolean }
    expect(empty.count).toBe(0)
    expect(empty.opensEmpty).toBe(true)
  })
})
