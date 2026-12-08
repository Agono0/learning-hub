/**
 * The four writers that take a deck or a card id from the request body and used to write through it
 * unchecked (#2421).
 *
 * Each of them now asks the same question the deck family asks: is this id the caller's? What a
 * person saw before and after is pinned below, one route at a time.
 *
 * The admitted half is a deck in the install's own content, which is where a single-device install
 * keeps everything, and a card in it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-writers-scope-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_WS = 'ws-writers-other'

type Route = Record<string, (req: Request) => Promise<Response>>

let owner: TestOwner
let deckElsewhere: number
let deckInInstall: number
let cardElsewhere: number
let cardInInstall: number

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  const conn = db.getDb()
  conn
    .insert(db.workspaces)
    .values({
      id: OTHER_WS,
      name: 'Another workspace',
      slug: 'writers-other',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  const deck = (name: string, workspaceId?: string) =>
    (
      conn
        .insert(db.decks)
        .values({ name, ...(workspaceId ? { workspaceId } : {}) } as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  const card = (deckId: number, front: string) =>
    (
      conn
        .insert(db.cards)
        .values({
          deckId,
          type: 'basic',
          content: { basic: { front, back: 'a' } },
          due: new Date().toISOString(),
        } as never)
        .returning()
        .all()[0] as { id: number }
    ).id

  deckElsewhere = deck('Deck elsewhere', OTHER_WS)
  deckInInstall = deck('Deck in the install')
  cardElsewhere = card(deckElsewhere, 'q elsewhere')
  cardInInstall = card(deckInInstall, 'q install')
})

describe('anki/connect', () => {
  it("refuses a mapping for another workspace's card", async () => {
    const route = (await import('@/server/handlers/anki/connect/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/anki/connect', {
        method: 'POST',
        json: { action: 'sync_card', cardId: cardElsewhere, ankiNoteId: 4242 },
      }),
    )
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code?: string }).code).toBe('card_not_found')
  })

  it('maps a card in the install', async () => {
    const route = (await import('@/server/handlers/anki/connect/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/anki/connect', {
        method: 'POST',
        json: { action: 'sync_card', cardId: cardInInstall, ankiNoteId: 4243 },
      }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok?: boolean }).ok).toBe(true)
  })
})

describe('audio/circadian/commute', () => {
  it("gives no cues for another workspace's deck", async () => {
    const route = (await import('@/server/handlers/audio/circadian/commute/route')) as unknown as Route
    const res = await route.GET!(
      owner.request(`/api/audio/circadian/commute?deckId=${deckElsewhere}`, { method: 'GET' }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe(
      'deck_not_in_workspace',
    )
  })

  it("files no session against another workspace's deck", async () => {
    const route = (await import('@/server/handlers/audio/circadian/commute/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/audio/circadian/commute', {
        method: 'POST',
        json: {
          sessionMode: 'commute',
          deckId: deckElsewhere,
          cardsReviewed: 0,
          durationSeconds: 0,
          handsFreeInputs: [],
        },
      }),
    )
    expect(res.status).toBe(403)
  })

  it("grades no card from another workspace, and still grades the caller's", async () => {
    const route = (await import('@/server/handlers/audio/circadian/commute/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/audio/circadian/commute', {
        method: 'POST',
        json: {
          sessionMode: 'commute',
          cardsReviewed: 2,
          durationSeconds: 0,
          handsFreeInputs: [
            {
              cardId: cardElsewhere,
              inputType: 'manual_tap',
              grade: 3,
              latencyMs: 900,
              timestamp: new Date().toISOString(),
            },
            {
              cardId: cardInInstall,
              inputType: 'manual_tap',
              grade: 3,
              latencyMs: 900,
              timestamp: new Date().toISOString(),
            },
          ],
        },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      gradedCount: number
      failed: Array<{ cardId: number }>
    }
    expect(body.gradedCount).toBe(1)
    expect(body.failed.map((f) => f.cardId)).toEqual([cardElsewhere])
  })

  it('files a session against a deck in the install', async () => {
    const route = (await import('@/server/handlers/audio/circadian/commute/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/audio/circadian/commute', {
        method: 'POST',
        json: {
          sessionMode: 'commute',
          deckId: deckInInstall,
          cardsReviewed: 0,
          durationSeconds: 0,
          handsFreeInputs: [],
        },
      }),
    )
    expect(res.status).toBe(200)
  })
})

describe('share-channels publish-from-library', () => {
  const publish = (deckId: number) => ({
    action: 'publish-from-library',
    channelId: 'chan-writers-scope',
    authorHandle: 'agono',
    visibility: 'link',
    deckId,
  })

  it("does not publish another workspace's deck into a channel", async () => {
    const route = (await import('@/server/handlers/share-channels/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/share-channels', { method: 'POST', json: publish(deckElsewhere) }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe(
      'deck_not_in_workspace',
    )
  })

  it('publishes a deck in the install', async () => {
    const route = (await import('@/server/handlers/share-channels/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/share-channels', { method: 'POST', json: publish(deckInInstall) }),
    )
    expect(res.status).not.toBe(403)
  })
})

describe('reading/sq3r convert', () => {
  it("does not create cards in another workspace's deck", async () => {
    const route = (await import('@/server/handlers/reading/sq3r/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/reading/sq3r', {
        method: 'POST',
        json: { sourceId: 1, deckId: deckElsewhere },
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe(
      'deck_not_in_workspace',
    )
  })

  it('admits a deck in the install, and then asks about the source', async () => {
    const route = (await import('@/server/handlers/reading/sq3r/route')) as unknown as Route
    const res = await route.POST!(
      owner.request('/api/reading/sq3r', {
        method: 'POST',
        json: { sourceId: 1, deckId: deckInInstall },
      }),
    )
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code?: string }).code).toBe(
      'source_not_found',
    )
  })
})
