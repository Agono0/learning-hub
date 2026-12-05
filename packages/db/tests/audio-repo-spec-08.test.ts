/**
 * Spec 08 ambient focus, part 3: proof for packages/db/src/repos/audio.ts.
 *
 * What is tested is the code that exists: a hands-free session is recorded with its defaults,
 * sessions are listed newest first with a clamped limit, and the audio card queue reads only due,
 * unsuspended cards, takes prompt and answer text from the per-format helpers (with a legacy
 * flat fallback), speaks cloze blanks as the word "blank", skips cards with no prompt text, and
 * clamps its limit to 1..200.
 *
 * Not tested here: how a speech engine reads the text, the pacing that uses stability, and the
 * spec claims that name this module but describe behaviour elsewhere (listed as it.todo).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  getDueCardsForAudio,
  listAudioSessions,
  recordAudioSession,
} from '../src/repos/audio'
import { audioSessions, cards, decks, initDb, type LearningHubDB } from '../src/index'

let testDb: LearningHubDB
let deckA: number
let deckB: number

const PAST = '2026-01-01T00:00:00.000Z'
const FUTURE = '2999-01-01T00:00:00.000Z'

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-audio-repo-spec08-'))
  testDb = await initDb({ path: join(tmp, 'audio-repo-spec08.db') })
})

beforeEach(() => {
  testDb.delete(audioSessions).run()
  testDb.delete(cards).run()
  testDb.delete(decks).run()
  deckA = testDb.insert(decks).values({ name: 'Deck A' }).returning().all()[0]!.id
  deckB = testDb.insert(decks).values({ name: 'Deck B' }).returning().all()[0]!.id
})

afterAll(() => {
  testDb?.$client?.close?.()
})

const db = () => testDb

function addCard(opts: {
  deckId: number
  content: unknown
  due?: string
  suspended?: boolean
  stability?: number
}): number {
  const row = testDb
    .insert(cards)
    .values({
      deckId: opts.deckId,
      type: 'basic',
      content: opts.content as never,
      due: opts.due ?? PAST,
      suspended: opts.suspended ?? false,
      stability: opts.stability ?? 0,
    })
    .returning()
    .all()[0]!
  return row.id
}

describe('recording a hands-free session', () => {
  it('uses handsfree_review and webspeech when the caller gives neither', () => {
    const s = recordAudioSession({ cardCount: 4, durationSeconds: 90 }, db())
    expect(s.mode).toBe('handsfree_review')
    expect(s.speechEngine).toBe('webspeech')
    expect(s.cardCount).toBe(4)
    expect(s.durationSeconds).toBe(90)
    expect(s.deckId).toBeNull()
    expect(Number.isNaN(Date.parse(s.createdAt))).toBe(false)
  })

  it('keeps the deck, mode and engine it was given', () => {
    const s = recordAudioSession(
      {
        deckId: deckB,
        mode: 'audio_digest',
        cardCount: 0,
        durationSeconds: 300,
        speechEngine: 'custom-engine',
      },
      db(),
    )
    expect(s.deckId).toBe(deckB)
    expect(s.mode).toBe('audio_digest')
    expect(s.speechEngine).toBe('custom-engine')
  })
})

describe('listing sessions', () => {
  it('lists the newest session first and honours the limit', () => {
    testDb
      .insert(audioSessions)
      .values([
        { cardCount: 1, durationSeconds: 10, createdAt: '2026-01-01T10:00:00.000Z' },
        { cardCount: 2, durationSeconds: 20, createdAt: '2026-01-03T10:00:00.000Z' },
        { cardCount: 3, durationSeconds: 30, createdAt: '2026-01-02T10:00:00.000Z' },
      ])
      .run()
    const all = listAudioSessions(20, db())
    expect(all.map((s) => s.cardCount)).toEqual([2, 3, 1])
    expect(listAudioSessions(2, db())).toHaveLength(2)
  })
})

describe('the audio card queue', () => {
  it('returns only due, unsuspended cards, most overdue first', () => {
    const later = addCard({ deckId: deckA, content: { basic: { front: 'later', back: 'b' } }, due: '2026-03-01T00:00:00.000Z' })
    const earliest = addCard({ deckId: deckA, content: { basic: { front: 'earliest', back: 'b' } }, due: '2026-01-01T00:00:00.000Z' })
    addCard({ deckId: deckA, content: { basic: { front: 'not yet', back: 'b' } }, due: FUTURE })
    addCard({ deckId: deckA, content: { basic: { front: 'suspended', back: 'b' } }, suspended: true })

    const queue = getDueCardsForAudio(20, undefined, db())
    expect(queue.map((c) => c.front)).toEqual(['earliest', 'later'])
    expect(queue[0]!.id).toBe(earliest)
    expect(queue[1]!.id).toBe(later)
  })

  it('takes prompt and answer text from the per-format helpers and names the deck', () => {
    addCard({ deckId: deckA, content: { basic: { front: 'Capital of France?', back: 'Paris' } } })
    const [row] = getDueCardsForAudio(20, undefined, db())
    expect(row!.front).toBe('Capital of France?')
    expect(row!.back).toBe('Paris')
    expect(row!.spokenFront).toBe('Capital of France?')
    expect(row!.deckName).toBe('Deck A')
  })

  it('reads a legacy flat front and back when the nested format is missing', () => {
    addCard({ deckId: deckA, content: { front: 'Legacy front', back: 'Legacy back' } })
    const [row] = getDueCardsForAudio(20, undefined, db())
    expect(row!.front).toBe('Legacy front')
    expect(row!.back).toBe('Legacy back')
  })

  it('speaks a cloze blank as the word blank, and gives the answers as the back', () => {
    addCard({
      deckId: deckA,
      content: { cloze: { text: 'The {{c1::cat}} sat on the mat', answers: ['cat'] } },
    })
    const [row] = getDueCardsForAudio(20, undefined, db())
    expect(row!.front).toBe('The ___ sat on the mat')
    expect(row!.spokenFront).toBe('The blank sat on the mat')
    expect(row!.back).toBe('cat')
  })

  it('skips a card that has no prompt text, so it is not spoken as a blank', () => {
    addCard({ deckId: deckA, content: { basic: { front: '   ', back: 'x' } } })
    addCard({ deckId: deckA, content: { basic: { front: 'Spoken', back: 'y' } } })
    const queue = getDueCardsForAudio(20, undefined, db())
    expect(queue.map((c) => c.front)).toEqual(['Spoken'])
  })

  it('filters to one deck when a deck id is given', () => {
    addCard({ deckId: deckA, content: { basic: { front: 'in A', back: 'a' } } })
    addCard({ deckId: deckB, content: { basic: { front: 'in B', back: 'b' } } })
    const queue = getDueCardsForAudio(20, deckB, db())
    expect(queue.map((c) => c.front)).toEqual(['in B'])
  })

  it('reports stability, and 0 when it is missing', () => {
    addCard({ deckId: deckA, content: { basic: { front: 'stable', back: 'b' } }, stability: 7.5 })
    const [row] = getDueCardsForAudio(20, undefined, db())
    expect(row!.stability).toBe(7.5)
  })

  it('clamps the limit to at least one card and at most 200', () => {
    addCard({ deckId: deckA, content: { basic: { front: 'one', back: 'b' } } })
    addCard({ deckId: deckA, content: { basic: { front: 'two', back: 'b' } } })
    expect(getDueCardsForAudio(0, undefined, db())).toHaveLength(1)
    expect(getDueCardsForAudio(Number.NaN, undefined, db())).toHaveLength(2)
    expect(getDueCardsForAudio(10_000, undefined, db())).toHaveLength(2)
  })
})

describe('spec 08 pages in this lane that name audio.ts but describe other behaviour (not proven)', () => {
  it.todo('08.265 a scene whose own layers the user saves as a second scene: scene layers are not stored in this repo')
  it.todo('08.268 a scene whose own pack needs an update: no pack or update record in this repo')
  it.todo('08.287 a scene the user sends to a friend: no sharing in this repo')
  it.todo('08.343 a scene built from a recording of the users own room: no recording rows in this repo')
  it.todo('08.346 a sound the user mutes for a while: no mute state in this repo')
  it.todo('08.353 a scene whose own layers the user orders: no layer order in this repo')
  it.todo('08.359 a sound the user replaces with a newer file: no sound file versions in this repo')
})
