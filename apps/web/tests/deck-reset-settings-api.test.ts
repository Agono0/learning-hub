/**
 * Resetting a deck's settings (spec 10.101 RSD-001): the act names every differing value with both
 * sides, re-points the deck at the default preset, touches no card state, says nothing is wrong for a
 * deck already on the default, and undoes inside its window.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-reset-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/decks/[id]/reset-settings/route')
let U: typeof import('@/server/handlers/decks/[id]/reset-settings/undo/route')
let owner: TestOwner
let driftedId: number
let defaultId: number
let cardId: number

const ctxFor = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

const reset = (id: number) =>
  R.POST(owner.request(`/api/decks/${id}/reset-settings`, { method: 'POST', json: {} }), ctxFor(id))
const undo = (id: number) =>
  U.POST(
    owner.request(`/api/decks/${id}/reset-settings/undo`, { method: 'POST', json: {} }),
    ctxFor(id),
  )

const deckRow = (id: number) =>
  getDb()
    .select()
    .from(decks)
    .all()
    .find((row) => row.id === id)!

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/decks/[id]/reset-settings/route')
  U = await import('@/server/handlers/decks/[id]/reset-settings/undo/route')
  const db = getDb()
  driftedId = db
    .insert(decks)
    .values({
      name: 'Drifted',
      maxReviewsPerDay: 120,
      maxIntervalDays: 365,
      newCardOrder: 'random',
      siblingHoldDays: 3,
      easyWeekdays: 0b0010100,
      newCardsIgnoreReviewCap: true,
    })
    .returning()
    .all()[0]!.id
  defaultId = db.insert(decks).values({ name: 'Already default' }).returning().all()[0]!.id
  cardId = db
    .insert(cards)
    .values({
      deckId: driftedId,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front: 'q', back: 'a' } } as never,
    })
    .returning()
    .all()[0]!.id
})

describe('POST /api/decks/:id/reset-settings', () => {
  it('names every differing value and re-points the deck (RSD-001.1, RSD-001.2, RSD-001.8)', async () => {
    const res = await reset(driftedId)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      changesNothing: boolean
      changes: { key: string; current: unknown; next: unknown }[]
      presetId: number
    }
    expect(body.changesNothing).toBe(false)
    expect(body.changes.map((change) => change.key)).toEqual([
      'maxReviewsPerDay',
      'maxIntervalDays',
      'newCardsIgnoreReviewCap',
      'newCardOrder',
      'siblingHoldDays',
      'easyWeekdays',
    ])
    expect(body.changes[0]).toEqual({ key: 'maxReviewsPerDay', current: 120, next: null })
    const row = deckRow(driftedId)
    expect(row.presetId).toBe(body.presetId)
    expect(row.maxReviewsPerDay).toBeNull()
    expect(row.newCardOrder).toBe('added')
  })

  it('leaves the card alone: settings only (RSD-001.3)', () => {
    const card = getDb()
      .select()
      .from(cards)
      .all()
      .find((row) => row.id === cardId)!
    expect(card.due).toBe('2020-01-01T00:00:00.000Z')
  })

  it('says nothing is wrong for a deck already on the default (RSD-001.6)', async () => {
    const res = await reset(defaultId)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { changesNothing: boolean; changes: unknown[] }
    expect(body.changesNothing).toBe(true)
    expect(body.changes).toEqual([])
  })

  it('undoes inside the window, restoring the prior values and pointer (RSD-001.7)', async () => {
    const res = await undo(driftedId)
    expect(res.status).toBe(200)
    const row = deckRow(driftedId)
    expect(row.maxReviewsPerDay).toBe(120)
    expect(row.newCardOrder).toBe('random')
    expect(row.presetId).toBeNull()
  })

  it('refuses a second undo with nothing left to restore', async () => {
    expect((await undo(driftedId)).status).toBe(404)
  })
})

describe('access', () => {
  it('answers 401 to a reset and an undo with no session, and changes nothing', async () => {
    const before = JSON.stringify(deckRow(driftedId))
    const bare = (path: string) =>
      new Request(`${ORIGIN}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', host: 'localhost:3000' },
        body: '{}',
      })
    const resetRes = await R.POST(bare(`/api/decks/${driftedId}/reset-settings`), ctxFor(driftedId))
    const undoRes = await U.POST(
      bare(`/api/decks/${driftedId}/reset-settings/undo`),
      ctxFor(driftedId),
    )
    expect(resetRes.status).toBe(401)
    expect(undoRes.status).toBe(401)
    expect(JSON.stringify(deckRow(driftedId))).toBe(before)
  })

  it('answers 401 to the undo read with no session, and the same read with one', async () => {
    // LH-AUTH: the GET had no guard while the POST beside it did, so this is the pair that keeps
    // them together. `undoable` is the only thing it answers, and it is deck state.
    const bare = new Request(`${ORIGIN}/api/decks/${driftedId}/reset-settings`, {
      method: 'GET',
      headers: { host: 'localhost:3000' },
    })
    expect((await R.GET(bare, ctxFor(driftedId))).status).toBe(401)
    const authed = await R.GET(
      owner.request(`/api/decks/${driftedId}/reset-settings`, { method: 'GET' }),
      ctxFor(driftedId),
    )
    expect(authed.status).toBe(200)
    expect(await authed.json()).toEqual({ undoable: expect.any(Boolean) })
  })
})
