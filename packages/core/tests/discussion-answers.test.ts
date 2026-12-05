/** Answers, the accepted answer and the unanswered queue (LMS-101). */
import { describe, expect, it } from 'vitest'
import {
  ANSWER_MAX,
  ANSWER_EDIT_WINDOW_MS,
  UNANSWERED_AFTER_MS,
  accept,
  answer,
  checkAnswer,
  editAnswer,
  orderAnswers,
  unaccept,
  unanswered,
  type Answer,
} from '../src/discussion/answers'

const DAY = 24 * 60 * 60 * 1000

const make = (over: Partial<Answer> = {}): Answer => ({
  id: 'a1',
  questionId: 'q1',
  authorId: 'u2',
  body: 'Because the event is finished.',
  teacher: false,
  accepted: false,
  at: 10,
  ...over,
})

describe('answering', () => {
  it('caps an answer at two thousand characters', () => {
    expect(checkAnswer('x'.repeat(ANSWER_MAX))).toBeNull()
    expect(checkAnswer('x'.repeat(ANSWER_MAX + 1))).toBe('too-long')
    expect(
      answer({
        id: 'a1',
        questionId: 'q1',
        authorId: 'u2',
        body: 'x'.repeat(ANSWER_MAX + 1),
        teacher: false,
        at: 1,
      }),
    ).toEqual({
      ok: false,
      refused: 'too-long',
    })
  })

  it('takes the teacher label from the server, not the client', () => {
    const out = answer({
      id: 'a1',
      questionId: 'q1',
      authorId: 't1',
      body: 'Here is why.',
      teacher: true,
      at: 1,
    })
    expect(out.ok && out.answer.teacher).toBe(true)
  })
})

describe('the accepted answer', () => {
  it('keeps exactly one accepted answer per question', () => {
    const answers = [make({ id: 'a1' }), make({ id: 'a2' })]
    const first = accept({ answers, answerId: 'a1', by: { kind: 'asker' } })
    if (!first.ok) throw new Error('the asker may accept an answer')
    expect(first.answers.filter((a) => a.accepted).map((a) => a.id)).toEqual(['a1'])
    const second = accept({ answers: first.answers, answerId: 'a2', by: { kind: 'teacher' } })
    if (!second.ok) throw new Error('a teacher may accept an answer')
    expect(second.answers.filter((a) => a.accepted).map((a) => a.id)).toEqual(['a2'])
  })

  it('changes no score, streak or league figure', () => {
    const out = accept({ answers: [make()], answerId: 'a1', by: { kind: 'teacher' } })
    expect(out.ok && out.scoreChanged).toBe(false)
  })

  it('refuses an answer that is not on the question', () => {
    expect(accept({ answers: [make()], answerId: 'nope', by: { kind: 'asker' } })).toEqual({
      ok: false,
      refused: 'not-found',
    })
  })

  it('puts the question back to unanswered when the accepted answer goes', () => {
    expect(unaccept([make({ accepted: true })], 'a1')[0]!.accepted).toBe(false)
  })
})

describe('ordering and editing', () => {
  it('orders accepted first, then a teacher answer, then time', () => {
    const answers = [
      make({ id: 'late', at: 30 }),
      make({ id: 'teacher', teacher: true, at: 20 }),
      make({ id: 'accepted', accepted: true, at: 40 }),
      make({ id: 'early', at: 10 }),
    ]
    expect(orderAnswers(answers).map((a) => a.id)).toEqual(['accepted', 'teacher', 'early', 'late'])
  })

  it('lets the author edit inside fifteen minutes and a teacher after', () => {
    const inside = editAnswer({
      answer: make(),
      body: 'Clearer',
      at: 10 + ANSWER_EDIT_WINDOW_MS,
      editor: { kind: 'author' },
    })
    expect(inside.ok && inside.answer.body).toBe('Clearer')
    const outside = editAnswer({
      answer: make(),
      body: 'Clearer',
      at: 10 + ANSWER_EDIT_WINDOW_MS + 1,
      editor: { kind: 'author' },
    })
    expect(outside).toEqual({ ok: false, refused: 'window-closed' })
    const teacher = editAnswer({
      answer: make(),
      body: 'Clearer',
      at: 10 + ANSWER_EDIT_WINDOW_MS * 4,
      editor: { kind: 'teacher' },
    })
    expect(teacher.ok && teacher.answer.editedAt).toBe(10 + ANSWER_EDIT_WINDOW_MS * 4)
  })
})

describe('the unanswered queue', () => {
  it('lists a question with no answer after seven days and not before', () => {
    expect(unanswered({ questionAt: 0, answers: [], now: UNANSWERED_AFTER_MS })).toBe(true)
    expect(unanswered({ questionAt: 0, answers: [], now: 6 * DAY })).toBe(false)
    expect(unanswered({ questionAt: 0, answers: [make()], now: 30 * DAY })).toBe(false)
  })
})
