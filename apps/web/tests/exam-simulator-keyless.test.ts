/**
 * POST /api/curriculum/exam/simulator, action `grade` — a card that carries no key
 * is refused and named, never scored.
 *
 * The mock is the third surface that has to refuse a keyless question (ARE-056
 * rule 1). The paper refuses at build time and again at grade time; this route
 * used to count the same question as a wrong answer, which shows the learner a
 * score they did not earn and offers the question back as a miss to re-learn.
 *
 * The negative assertion, in the order the rule asks for it:
 *  - the first gate is the card lookup. A submission whose card is not in the
 *    database is skipped before grading, so a refused row carrying this card's id
 *    and prompt proves the lookup ran and found the card.
 *  - the keyless question is named: card id, type, prompt and reason.
 *  - no score and no deduction come from it: it is absent from `results`, absent
 *    from `missedCards`, and `totalQuestions` counts only the graded questions.
 *  - the guard is what produces that: deleting the `continue` in
 *    route.ts makes this file fail, because the card then counts as wrong.
 */
import { type Body } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type CardContent, type CardFormat } from '@learning-hub/core/types'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sim-keyless-')), 'c.db')

let route: typeof import('../app/api/curriculum/exam/simulator/route')
let dbModule: typeof import('@learning-hub/db')
let owner: TestOwner

let keyedId: number
let wrongId: number
let keylessId: number
const KEYLESS_PROMPT = 'Name the treaty that ended the war.'

beforeAll(async () => {
  owner = await makeTestOwner()
  route = await import('../app/api/curriculum/exam/simulator/route')
  dbModule = await import('@learning-hub/db')

  const deckId = dbModule.db
    .insert(dbModule.decks)
    .values({ name: 'Keyless probe' })
    .returning()
    .all()[0].id

  const addCard = (content: CardContent, type: CardFormat = 'basic'): number =>
    dbModule.db
      .insert(dbModule.cards)
      .values({ deckId, type, due: '2020-01-01T00:00:00.000Z', content })
      .returning()
      .all()[0].id

  keyedId = addCard({ basic: { front: 'Capital of France?', back: 'Paris' } })
  wrongId = addCard({ basic: { front: 'Capital of Spain?', back: 'Madrid' } })
  keylessId = addCard({ basic: { front: KEYLESS_PROMPT, back: '' } })
})

async function grade(submissions: Array<{ cardId: number; answer: string }>) {
  const res = await route.POST(
    owner.request('/api/curriculum/exam/simulator', {
      method: 'POST',
      json: { action: 'grade', submissions },
    }),
  )
  return { res, body: (await res.json()) as Body }
}

describe('flashcard mock grading with a keyless card', () => {
  it('names the keyless question and scores only the questions it graded', async () => {
    const { res, body } = await grade([
      { cardId: keyedId, answer: 'Paris' },
      { cardId: wrongId, answer: 'Barcelona' },
      { cardId: keylessId, answer: 'Westphalia' },
    ])

    expect(res.status).toBe(200)

    // Named, with everything a reader needs to find the card.
    expect(body.refused).toEqual([
      { cardId: keylessId, type: 'basic', prompt: KEYLESS_PROMPT, reason: 'keyless_question' },
    ])

    // No score, no deduction, no miss.
    expect(body.results.map((r: { cardId: number }) => r.cardId)).toEqual([keyedId, wrongId])
    expect(body.missedCards.map((m: { front: string }) => m.front)).toEqual([
      '[Exam Miss] Capital of Spain?',
    ])
    expect(body.totalQuestions).toBe(2)
    expect(body.correctCount).toBe(1)
    expect(body.score).toBe(50)
    expect(body.bloomBreakdown.remember).toEqual({ total: 2, correct: 1 })
  })

  it('refuses a keyless question even when it is the only submission', async () => {
    const { res, body } = await grade([{ cardId: keylessId, answer: '' }])

    expect(res.status).toBe(200)
    expect(body.refused).toHaveLength(1)
    expect(body.refused[0].cardId).toBe(keylessId)
    expect(body.totalQuestions).toBe(0)
    expect(body.correctCount).toBe(0)
    expect(body.score).toBe(0)
    expect(body.results).toEqual([])
    expect(body.missedCards).toEqual([])
  })

  it('still grades a keyed question that the learner gets wrong', async () => {
    const { body } = await grade([{ cardId: wrongId, answer: 'Barcelona' }])

    expect(body.refused).toEqual([])
    expect(body.totalQuestions).toBe(1)
    expect(body.correctCount).toBe(0)
    expect(body.score).toBe(0)
    // The id travels with the miss: it is what the "make cards from the misses" action files under
    // a deck, and `front`/`back` alone cannot name the card it came from.
    expect(body.missedCards).toEqual([
      { cardId: wrongId, front: '[Exam Miss] Capital of Spain?', back: 'Madrid' },
    ])
  })
})
