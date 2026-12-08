/**
 * A route that changes one card by an id in the body checks that card against the caller.
 *
 * These seven routes wrote study state - a grade, an undo, an attempt image, a cue, a dismissal, a
 * telemetry row, a dual-coding analysis - against whatever card id the body carried. Nothing read
 * the card, so a request could grade, dismiss or annotate a card in another workspace.
 *
 * The refusal is 404 `card_not_found` for both a card in another workspace and a card that does not
 * exist. A 403 for the first would tell a stranger that the id is real, so the two answers are the
 * same on purpose; `requireCardInWorkspace` in `apps/web/src/server/deck-scope.ts` is where that is
 * decided. The admitted half is a card in the install's own content, which is what a single-device
 * install has.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-check-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_WS = 'ws-card-check-other'

type Route = Record<string, (req: Request) => Promise<Response>>

let owner: TestOwner
let cardElsewhere: number
let cardInInstall: number

const post = (path: string, json: unknown) => owner.request(path, { method: 'POST', json })

const preReview = (id: number) => ({
  id,
  due: new Date().toISOString(),
  stability: 1,
  difficulty: 5,
  elapsedDays: 0,
  scheduledDays: 1,
  reps: 0,
  lapses: 0,
  state: 0,
  lastReview: null,
  learningStep: 0,
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: OTHER_WS,
      name: 'Another workspace',
      slug: 'card-check-other',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  const deck = (values: Record<string, unknown>) =>
    (
      db.getDb()
        .insert(db.decks)
        .values(values as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  const card = (values: Record<string, unknown>) =>
    (
      db.getDb()
        .insert(db.cards)
        .values({
          type: 'basic',
          content: { basic: { front: 'q', back: 'a' } },
          due: new Date().toISOString(),
          ...values,
        } as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  const deckElsewhere = deck({ name: 'Deck elsewhere', workspaceId: OTHER_WS })
  const deckInInstall = deck({ name: 'Deck in the install' })
  cardElsewhere = card({ deckId: deckElsewhere, workspaceId: OTHER_WS })
  cardInInstall = card({ deckId: deckInInstall })
})

const route = async (path: string) => (await import(path)) as unknown as Route

describe('a card in another workspace', () => {
  it('cannot be graded', async () => {
    const r = await route('@/server/handlers/review/route')
    const res = await r.POST!(post('/api/review', { cardId: cardElsewhere, grade: 3, confidence: 1 }))
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'card_not_found' })
  })

  it('cannot have a review undone on it', async () => {
    const r = await route('@/server/handlers/review/undo/route')
    const res = await r.POST!(
      post('/api/review/undo', { cardId: cardElsewhere, preReview: preReview(cardElsewhere) }),
    )
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'card_not_found' })
  })

  it('cannot take an attempt image', async () => {
    const r = await route('@/server/handlers/review/attempt-image/route')
    const res = await r.POST!(
      post('/api/review/attempt-image', {
        cardId: cardElsewhere,
        imageData: 'data:image/png;base64,AAAAAAAAAAAA',
      }),
    )
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'card_not_found' })
  })

  it('cannot be analysed for dual coding', async () => {
    const r = await route('@/server/handlers/cognitive/dual-coding/route')
    const res = await r.POST!(post('/api/cognitive/dual-coding', { cardId: cardElsewhere, text: 'x' }))
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'card_not_found' })
  })

  it('cannot be dismissed from the retrieval audit', async () => {
    const r = await route('@/server/handlers/retrieval-forgetting/route')
    const res = await r.POST!(post('/api/retrieval-forgetting', { action: 'dismiss', cardId: cardElsewhere }))
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'card_not_found' })
  })

  it('cannot have a TMR cue minted for it', async () => {
    const r = await route('@/server/handlers/audio/tmr/cues/route')
    const res = await r.POST!(post('/api/audio/tmr/cues', { action: 'mint_cue', cardId: cardElsewhere }))
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'card_not_found' })
  })

  it('cannot take a cognitive-load telemetry row', async () => {
    const r = await route('@/server/handlers/cognitive/load/route')
    const res = await r.POST!(
      post('/api/cognitive/load', { cardId: cardElsewhere, responseLatencyMs: 100 }),
    )
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'card_not_found' })
  })
})

describe("a card in the install's own content", () => {
  it('is still analysed for dual coding', async () => {
    const r = await route('@/server/handlers/cognitive/dual-coding/route')
    const res = await r.POST!(post('/api/cognitive/dual-coding', { cardId: cardInInstall, text: 'x' }))
    expect(res.status).toBeLessThan(300)
  })
})
