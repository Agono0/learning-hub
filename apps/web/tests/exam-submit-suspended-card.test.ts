/**
 * A card suspended while the paper is open is not graded on submit (#3420).
 *
 * The mock issues a paper, the learner works through it, and a card can be suspended in between -
 * retired from review, or suspended by the scheduler. The submit path looked cards up by id and
 * graded whatever came back, so an answer to a card the learner had already retired still moved that
 * skill's mastery and still counted in their score.
 *
 * This runs the real handler against a real database: the suspended card is submitted with the
 * correct answer and must not appear in `graded`, while the live card on the same paper is graded.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-suspended-submit-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let route: typeof import('@/server/handlers/curriculum/exam/route')
let owner: TestOwner
let liveCardId = 0
let suspendedCardId = 0

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/curriculum/exam/route')
  const deckId = getDb().insert(decks).values({ name: 'Suspended paper' }).returning().all()[0]!.id
  const make = (front: string, suspended: boolean) =>
    getDb()
      .insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        stability: 12.5,
        difficulty: 4.25,
        suspended,
        content: { basic: { front, back: 'answer' } } as never,
      })
      .returning()
      .all()[0]!.id
  liveCardId = make('still in rotation', false)
  suspendedCardId = make('retired mid-session', true)
})

const submit = (results: Array<{ cardId: number; answer: string }>) =>
  route.POST(
    owner.request('/api/curriculum/exam', {
      method: 'POST',
      json: { action: 'submit', results },
    }),
  )

describe('submit grades only what is still in rotation', () => {
  it('leaves a suspended card out of the graded rows, even with the right answer', async () => {
    const res = await submit([
      { cardId: liveCardId, answer: 'answer' },
      { cardId: suspendedCardId, answer: 'answer' },
    ])
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      graded: { cardId: number; correct: boolean }[]
    }
    const ids = body.graded.map((g) => g.cardId)
    expect(ids).toContain(liveCardId)
    expect(ids).not.toContain(suspendedCardId)
  })

  it('returns the totals the result screen shows, counted from the graded rows', async () => {
    const res = await submit([
      { cardId: liveCardId, answer: 'answer' },
      { cardId: liveCardId, answer: 'wrong' },
    ])
    const body = (await res.json()) as { correct: number; scored: number }
    expect(body.scored).toBe(2)
    expect(body.correct).toBe(1)
  })

  it('counts only the live card, so a retired answer cannot inflate the score', async () => {
    const res = await submit([
      { cardId: liveCardId, answer: 'answer' },
      { cardId: suspendedCardId, answer: 'answer' },
    ])
    const body = (await res.json()) as { graded: { cardId: number; correct: boolean }[] }
    expect(body.graded).toHaveLength(1)
    expect(body.graded[0]!.cardId).toBe(liveCardId)
    expect(body.graded[0]!.correct).toBe(true)
  })
})
