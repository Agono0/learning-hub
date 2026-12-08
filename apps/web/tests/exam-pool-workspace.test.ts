/**
 * A paper is drawn from the caller's cards, not from whatever deck id the request named.
 *
 * `examPoolForDecks` took deck ids and filtered `inArray(cards.deckId, deckIds)` with
 * `eq(cards.suspended, false)`: no workspace predicate at all. A request naming another
 * workspace's deck drew a paper from its cards, so a person could be examined on cards that are
 * not theirs. The predicate belongs in the repo, where every caller gets it, and `workspaceId` is
 * required in the options so a new caller cannot forget it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-pool-ws-')), 'test.db')

const WS_A = 'ws-pool-a'
const WS_B = 'ws-pool-b'

let owner: TestOwner
let pool: typeof import('@learning-hub/db/repos/exam-profiles').examPoolForDecks
let deckA: number
let deckB: number
let deckInstall: number

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: 'http://localhost:3000' })
  ;({ examPoolForDecks: pool } = await import('@learning-hub/db/repos/exam-profiles'))
  for (const [id, slug] of [
    [WS_A, 'pool-a'],
    [WS_B, 'pool-b'],
  ] as const) {
    db.getDb()
      .insert(db.workspaces)
      .values({
        id,
        name: id,
        slug,
        createdBy: owner.actorId,
        createdWith: {},
        createdAt: new Date().toISOString(),
      })
      .run()
  }
  const deck = (name: string, workspaceId: string) =>
    (
      db.getDb()
        .insert(db.decks)
        .values({ name, workspaceId } as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  deckA = deck('Deck A', WS_A)
  deckB = deck('Deck B', WS_B)
  deckInstall = (
    db.getDb()
      .insert(db.decks)
      .values({ name: 'Deck in the install' } as never)
      .returning()
      .all()[0] as { id: number }
  ).id
  for (const [deckId, workspaceId, front] of [
    [deckA, WS_A, 'mine'],
    [deckB, WS_B, 'theirs'],
    [deckInstall, null, 'shared'],
  ] as const) {
    db.getDb()
      .insert(db.cards)
      .values({
        deckId,
        workspaceId,
        type: 'basic',
        content: { basic: { front, back: 'a' } },
        due: new Date().toISOString(),
      } as never)
      .run()
  }
})

describe('a paper drawn over deck ids', () => {
  it("keeps the other workspace's cards out of the pool", () => {
    const cards = pool([deckA, deckB], { workspaceId: WS_A })
    expect(cards).toHaveLength(1)
  })

  it('is empty when the only deck named is another workspace’s', () => {
    expect(pool([deckB], { workspaceId: WS_A })).toEqual([])
  })

  it("still draws the caller's own cards", () => {
    expect(pool([deckA], { workspaceId: WS_A })).toHaveLength(1)
  })

  it('still draws an install-level deck, which the install shares with everyone on it', () => {
    expect(pool([deckInstall], { workspaceId: WS_A })).toHaveLength(1)
  })
})
