/**
 * POST /api/curriculum/exam/simulator, action `grade` — a typed Arabic answer is
 * compared after the spec's normalisation (ARE-041), so a word written with a
 * tatweel or a diacritic is not marked wrong.
 *
 * The route used to call `matchText` directly, which strips combining marks by
 * NFKD but does not fold alef variants, teh marbuta, hamza carriers or the
 * tatweel, so `الكــتاب` was marked wrong against `الكتاب`. The change is the
 * normalise-then-compare step and nothing else: no negative marking, no numeric
 * tolerance, no per-type grader.
 *
 * The pair of cases is the point: the folded answer is correct, and a different
 * word is still wrong, so the change folds marks rather than accepting anything.
 */
import { type Body } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mock-typed-')), 'c.db')

let route: typeof import('../app/api/curriculum/exam/simulator/route')
let dbModule: typeof import('@learning-hub/db')
let owner: TestOwner

const WORD = 'الكتاب'
let cardId: number

beforeAll(async () => {
  owner = await makeTestOwner()
  route = await import('../app/api/curriculum/exam/simulator/route')
  dbModule = await import('@learning-hub/db')

  const deckId = dbModule.db
    .insert(dbModule.decks)
    .values({ name: 'Typed probe' })
    .returning()
    .all()[0].id
  cardId = dbModule.db
    .insert(dbModule.cards)
    .values({
      deckId,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front: 'The book', back: WORD } },
    })
    .returning()
    .all()[0].id
})

async function grade(answer: string) {
  const res = await route.POST(
    owner.request('/api/curriculum/exam/simulator', {
      method: 'POST',
      json: { action: 'grade', submissions: [{ cardId, answer }] },
    }),
  )
  const body = (await res.json()) as Body
  return { res, body }
}

describe('typed answers in the flashcard mock', () => {
  it('accepts the word written with a tatweel', async () => {
    const { res, body } = await grade('الكــتاب')
    expect(res.status).toBe(200)
    expect(body.results[0].correct).toBe(true)
    expect(body.correctCount).toBe(1)
    expect(body.score).toBe(100)
  })

  it('accepts the word written with diacritics', async () => {
    const { body } = await grade('الكِتَاب')
    expect(body.results[0].correct).toBe(true)
  })

  it('still marks a different word wrong', async () => {
    const { body } = await grade('القلم')
    expect(body.results[0].correct).toBe(false)
    expect(body.correctCount).toBe(0)
    expect(body.score).toBe(0)
  })
})
