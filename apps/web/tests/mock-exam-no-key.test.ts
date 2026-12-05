/**
 * The mock exam ships no grading key, and the score is the server's.
 *
 * The paper used to carry `answers` and `correctIndex` per question and the curriculum page graded
 * from them, so the browser decided the score. Both halves are asserted here: the payload has no
 * key at all, and a submitted answer is scored from the stored card whatever the client claims.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb, skills } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mock-no-key-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let H: typeof import('@/server/handlers/curriculum/exam/route')
let owner: TestOwner
let rightCardId = 0
let wrongCardId = 0

const post = (body: unknown) =>
  H.POST(owner.request('/api/curriculum/exam', { method: 'POST', json: body }))

const mcq = (question: string) =>
  ({ mcq: { question, options: ['N', 'Z', 'Q+'], correctIndex: 1 } }) as never

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  H = await import('@/server/handlers/curriculum/exam/route')
  const db = getDb()
  const deckId = db.insert(decks).values({ name: 'Mock deck' }).returning().all()[0]!.id
  const rightSkill = db.insert(skills).values({ name: 'Groups under addition' }).returning().get()
  const wrongSkill = db
    .insert(skills)
    .values({ name: 'Groups under multiplication' })
    .returning()
    .get()
  const insert = (skillId: number, question: string) =>
    db
      .insert(cards)
      .values({
        deckId,
        type: 'mcq',
        skillId,
        due: '2020-01-01T00:00:00.000Z',
        content: mcq(question),
      })
      .returning()
      .all()[0]!.id
  rightCardId = insert(rightSkill.id, 'Which is a group under +?')
  wrongCardId = insert(wrongSkill.id, 'Which is a group under x?')
})

describe('the mock paper', () => {
  it('carries no answer and no correct index', async () => {
    const body = await post({ action: 'mock', minutes: 20, formatMatch: true }).then((r) =>
      r.json(),
    )
    expect(body.ok).toBe(true)
    expect(body.exam.questions.length).toBeGreaterThan(0)
    for (const q of body.exam.questions) {
      expect('answers' in q).toBe(false)
      expect('correctIndex' in q).toBe(false)
    }
    const wire = JSON.stringify(body.exam)
    expect(wire).not.toContain('"answers"')
    expect(wire).not.toContain('"correctIndex"')
  })

  it('still carries what the taker needs to answer', async () => {
    const body = await post({ action: 'mock', minutes: 20, formatMatch: true }).then((r) =>
      r.json(),
    )
    const q = body.exam.questions.find((x: { cardId: number }) => x.cardId === rightCardId)
    expect(q.prompt.length).toBeGreaterThan(0)
    expect(q.options).toEqual(['N', 'Z', 'Q+'])
  })
})

describe('submitting a mock', () => {
  it('scores the answer on the server, not from the outcome the client claims', async () => {
    // The right answer, but the client claims it was wrong.
    const right = await post({
      action: 'submit',
      formatMatch: true,
      results: [{ cardId: rightCardId, answer: 'Z', outcome: 0 }],
    }).then((r) => r.json())
    // The wrong answer, but the client claims it was right.
    const wrong = await post({
      action: 'submit',
      formatMatch: true,
      results: [{ cardId: wrongCardId, answer: 'N', outcome: 1 }],
    }).then((r) => r.json())

    const rightGraded = right.graded.find((g: { cardId: number }) => g.cardId === rightCardId)
    const wrongGraded = wrong.graded.find((g: { cardId: number }) => g.cardId === wrongCardId)
    expect(rightGraded.pKnownAfter).toBeGreaterThan(wrongGraded.pKnownAfter)
    expect(wrongGraded.pKnownAfter).toBeLessThan(0.5)
  })

  it('accepts the option text as well as its letter', async () => {
    const body = await post({
      action: 'submit',
      formatMatch: true,
      results: [{ cardId: rightCardId, answer: 'z' }],
    }).then((r) => r.json())
    expect(body.ok).toBe(true)
    expect(body.graded[0].pKnownAfter).toBeGreaterThan(0)
  })
})

describe('a card edited between issue and submit', () => {
  it('is scored against the card as it stands now, not as it was when the paper was issued', async () => {
    // This is the documented behaviour of rebuilding the question from the stored card: the score
    // follows the card, not the copy the taker was shown. Pinned here so it is a decision on the
    // record rather than something a learner discovers.
    const paper = await post({ action: 'mock', minutes: 20, formatMatch: true }).then((r) =>
      r.json(),
    )
    expect(paper.exam.questions.some((q: { cardId: number }) => q.cardId === rightCardId)).toBe(
      true,
    )

    // The author fixes a mistake in the card: 'N' becomes the right answer, 'Z' the wrong one.
    getDb()
      .update(cards)
      .set({
        content: {
          mcq: {
            question: 'Which is a group under +?',
            options: ['N', 'Z', 'Q+'],
            correctIndex: 0,
          },
        } as never,
      })
      .where(eq(cards.id, rightCardId))
      .run()

    // The taker answers what they were shown as correct.
    const graded = await post({
      action: 'submit',
      formatMatch: true,
      formatMatch: true,
      results: [{ cardId: rightCardId, answer: 'Z' }],
    }).then((r) => r.json())
    expect(graded.graded[0].pKnownAfter).toBeLessThan(0.5)
  })
})


describe('a card suspended while the paper was being sat (#3420)', () => {
  it('does not move mastery, and is named as skipped', async () => {
    const db = getDb()
    const skill = db.insert(skills).values({ name: 'Withdrawn mid-sitting' }).returning().get()
    const deckId = db.insert(decks).values({ name: 'Withdrawn deck' }).returning().all()[0]!.id
    const id = db
      .insert(cards)
      .values({
        deckId,
        type: 'mcq',
        skillId: skill.id,
        due: '2020-01-01T00:00:00.000Z',
        content: mcq('Withdrawn question?'),
        suspended: true,
      })
      .returning()
      .all()[0]!.id
    const before = JSON.stringify(db.select().from(skills).where(eq(skills.id, skill.id)).all())
    const body = await post({
      action: 'submit',
      results: [{ cardId: id, answer: 'Z' }],
    }).then((r) => r.json())
    expect(body.ok).toBe(true)
    expect(body.graded).toEqual([])
    expect(body.skipped).toEqual([{ cardId: id, reason: 'suspended' }])
    expect(JSON.stringify(db.select().from(skills).where(eq(skills.id, skill.id)).all())).toBe(before)
  })

  it('still grades a live card on the same paper', async () => {
    const body = await post({
      action: 'submit',
      formatMatch: true,
      results: [{ cardId: rightCardId, answer: 'Z' }],
    }).then((r) => r.json())
    expect(body.graded).toHaveLength(1)
    expect(body.skipped).toEqual([])
  })
})
