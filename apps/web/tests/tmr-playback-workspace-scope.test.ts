/**
 * A sleep-playback record moves only the caller's cues (#2421).
 *
 * `POST /api/audio/tmr/cues` takes `playedCardIds` from the body for `record_sleep_playback` and
 * bumped the sleep counter on every cue in the list. A cue belongs to its card, and a card's
 * workspace is its deck's, so the list from the body is now narrowed to the cards the caller can see
 * before anything is recorded - a cue in another workspace is left alone, and the answer reports how
 * many were actually recorded rather than how many were sent.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tmr-playback-')), 't.db')

const OTHER = 'ws-somebody-else'

let route: typeof import('../src/server/handlers/audio/tmr/cues/route')
let store: typeof import('@learning-hub/db')
let circadian: typeof import('@learning-hub/db/repos/circadian')
let earcon: typeof import('@learning-hub/core/circadian')
let owner: TestOwner
let ownCard: number
let otherCard: number

const post = (body: unknown) =>
  route.POST(owner.request('/api/audio/tmr/cues', { method: 'POST', json: body }))

const cue = (cardId: number) =>
  circadian.getTmrCuesForSleepReplay(200).find((row) => row.cardId === cardId)

beforeAll(async () => {
  store = await import('@learning-hub/db')
  circadian = await import('@learning-hub/db/repos/circadian')
  earcon = await import('@learning-hub/core/circadian')
  owner = await makeTestOwner({ origin: 'http://localhost:3000' })
  route = await import('../src/server/handlers/audio/tmr/cues/route')

  const db = store.getDb()
  const deck = (workspaceId: string | null) =>
    (
      db
        .insert(store.decks)
        .values({ name: 'TMR', workspaceId })
        .returning()
        .all()[0] as { id: number }
    ).id
  const card = (deckId: number) =>
    (
      db
        .insert(store.cards)
        .values({
          deckId,
          type: 'basic',
          content: { basic: { front: 'q', back: 'a' } },
          due: new Date().toISOString(),
        })
        .returning()
        .all()[0] as { id: number }
    ).id
  ownCard = card(deck(null))
  otherCard = card(deck(OTHER))
  circadian.upsertTmrCue(ownCard, earcon.generateTmrEarcon(ownCard))
  circadian.upsertTmrCue(otherCard, earcon.generateTmrEarcon(otherCard))
})

describe('record_sleep_playback', () => {
  it('records the caller’s cue and leaves another workspace’s cue alone', async () => {
    const res = await post({ action: 'record_sleep_playback', playedCardIds: [ownCard, otherCard] })
    expect(res.status).toBe(200)
    expect(((await res.json()) as { playedCount: number }).playedCount).toBe(1)
    expect(cue(ownCard)?.timesCuedSleep).toBe(1)
    expect(cue(otherCard)?.timesCuedSleep).toBe(0)
  })
})
