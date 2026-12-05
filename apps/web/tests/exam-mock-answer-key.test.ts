/**
 * POST /api/curriculum/exam — the flashcard mock exam carries no answer key to the browser, and the
 * server decides what was right.
 *
 * `mock` used to return each question with `answers` and `correctIndex`, a cloze question whose
 * text still held `{{c1::answer}}`, and the page graded itself and told the server which cards it
 * had got right. The payload is now the paper only; `submit` takes what was typed and grades it
 * against the stored card.
 */
import { type Body } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mock-key-')), 'c.db')

let route: typeof import('../app/api/curriculum/exam/route')
let dbModule: typeof import('@learning-hub/db')
let owner: TestOwner

const ids: Record<string, number> = {}
const SECRETS = ['Glutamate-key', 'mitochondria-key', 'Paris-key', 'kebab-key']

beforeAll(async () => {
  owner = await makeTestOwner()
  route = await import('../app/api/curriculum/exam/route')
  dbModule = await import('@learning-hub/db')
  const { db, decks, cards } = dbModule
  const deckId = db.insert(decks).values({ name: 'Mock key' }).returning().all()[0].id
  const add = (name: string, type: string, content: object) => {
    ids[name] = db
      .insert(cards)
      .values({ deckId, type, due: '2020-01-01T00:00:00.000Z', content } as never)
      .returning()
      .all()[0].id
  }
  add('mcq', 'mcq', {
    mcq: {
      question: 'Primary LTP transmitter?',
      options: ['GABA', 'Glutamate-key', 'Dopamine'],
      correctIndex: 1,
    },
  })
  add('cloze', 'cloze', {
    cloze: {
      text: 'The {{c1::mitochondria-key}} makes energy.',
      answers: ['mitochondria-key'],
      mode: 'typein',
    },
  })
  add('basic', 'basic', { basic: { front: 'Capital of France?', back: 'Paris-key' } })
  add('typein', 'typein', { typein: { question: 'Name a dish', acceptedAnswers: ['kebab-key'] } })
})

const post = async (json: unknown) => {
  const res = await route.POST(owner.request('/api/curriculum/exam', { method: 'POST', json }))
  return { res, body: (await res.json()) as Body }
}

describe('mock exam payload', () => {
  it('carries no key: no answers, no correctIndex, no answer text', async () => {
    const { body } = await post({ action: 'mock', minutes: 60 })
    const exam = body.exam as { questions: Record<string, unknown>[] }
    expect(exam.questions).toHaveLength(4)
    for (const q of exam.questions) {
      expect(Object.keys(q).sort()).not.toContain('answers')
      expect(q.correctIndex).toBeUndefined()
      expect(q.answers).toBeUndefined()
    }
    const wire = JSON.stringify(body)
    expect(wire).not.toContain('correctIndex')
    expect(wire).not.toContain('"answers"')
    // the option list is part of the question; the marked answer is not
    for (const secret of SECRETS.filter((s) => s !== 'Glutamate-key'))
      expect(wire).not.toContain(secret)
  })

  it('shows a cloze question with a blank, not the answer', async () => {
    const { body } = await post({ action: 'mock', minutes: 60 })
    const cloze = (body.exam as { questions: { format: string; prompt: string }[] }).questions.find(
      (q) => q.format === 'cloze',
    )!
    expect(cloze.prompt).toBe('The ____ makes energy.')
  })
})

describe('mock exam grading happens on the server', () => {
  it('scores typed answers against the stored cards', async () => {
    const right = await post({
      action: 'submit',
      answers: [
        { cardId: ids.mcq, answer: 'b' },
        { cardId: ids.cloze, answer: 'Mitochondria-key' },
        { cardId: ids.basic, answer: 'paris-key' },
        { cardId: ids.typein, answer: 'kebab-key' },
      ],
    })
    expect(right.body.correct).toBe(4)
    expect(right.body.scored).toBe(4)
    const wrong = await post({
      action: 'submit',
      answers: [
        { cardId: ids.mcq, answer: 'a' },
        { cardId: ids.cloze, answer: 'nucleus' },
        { cardId: ids.basic, answer: 'Lyon' },
        { cardId: ids.typein, answer: '' },
      ],
    })
    expect(wrong.body.correct).toBe(0)
    expect(wrong.body.scored).toBe(4)
  })

  it('takes the option text as well as its letter', async () => {
    const { body } = await post({
      action: 'submit',
      answers: [{ cardId: ids.mcq, answer: 'glutamate-key' }],
    })
    expect(body.correct).toBe(1)
  })

  it('no longer accepts the browser reporting its own outcomes', async () => {
    const { res } = await post({
      action: 'submit',
      results: [{ cardId: ids.basic, outcome: 1 }],
    })
    expect(res.status).toBe(400)
  })

  it('scores a card once however many times it is sent', async () => {
    const { body } = await post({
      action: 'submit',
      answers: [
        { cardId: ids.basic, answer: 'Paris-key' },
        { cardId: ids.basic, answer: 'Paris-key' },
      ],
    })
    expect(body.scored).toBe(1)
  })
})
