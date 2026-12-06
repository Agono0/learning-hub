/**
 * The mock exam paints its questions with the one shared exercise renderer (`ExerciseInput`), the
 * same one the lesson player and the final exam use. This file is the contract between the two:
 * a mock question becomes a renderer exercise without its key, and what the renderer emits becomes
 * the `answer` string the server already grades (`gradeMockAnswer`). The POST shape does not change.
 *
 * Written before the renderer change: it fails until `mock-exercise.ts` exists.
 */
import { describe, expect, it } from 'vitest'
import {
  gradeMockAnswer,
  publicMockQuestion,
  type MockCard,
  type MockQuestion,
} from '@learning-hub/core/curriculum'
import { isAnswerReady } from '@/ui/exercises'
import { mockAnswerString, mockBreakdownRows, mockQuestionExercise } from '@/lib/mock-exercise'

const choice = (over: Partial<MockQuestion> = {}): MockQuestion => ({
  index: 0,
  cardId: 11,
  format: 'mcq',
  prompt: 'Which spacing helps most?',
  options: ['Massed', 'Expanding', 'None', 'Random'],
  answers: ['Expanding'],
  correctIndex: 1,
  points: 1,
  ...over,
})
const typed = (over: Partial<MockQuestion> = {}): MockQuestion => ({
  index: 1,
  cardId: 12,
  format: 'basic',
  prompt: 'The effect of testing on memory',
  answers: ['retrieval practice', 'testing effect'],
  points: 1,
  ...over,
})

// The grader works from the stored card, not from the question, so the round-trip test needs the
// card the question was built from. These two mirror `choice()` and `typed()`.
const mcqCard: MockCard = {
  id: 11,
  type: 'mcq',
  content: {
    mcq: {
      question: 'Which spacing helps most?',
      options: ['Massed', 'Expanding', 'None', 'Random'],
      correctIndex: 1,
    },
  },
}
const typeinCard: MockCard = {
  id: 12,
  type: 'typein',
  content: {
    typein: {
      question: 'The effect of testing on memory',
      acceptedAnswers: ['retrieval practice', 'testing effect'],
    },
  },
}

describe('a mock question as a renderer exercise', () => {
  it('is a multiple-choice exercise when the question has options, and carries its options', () => {
    const e = mockQuestionExercise(publicMockQuestion(choice()))
    expect(e.type).toBe('mcq')
    expect(e).toMatchObject({ prompt: 'Which spacing helps most?', options: choice().options })
  })
  it('is a typed-answer exercise when it has none', () => {
    expect(mockQuestionExercise(publicMockQuestion(typed())).type).toBe('typein')
  })
  it('never carries a key: no answer, answers, correctIndex or explanation on the exercise', () => {
    for (const q of [choice(), typed()]) {
      const e = mockQuestionExercise(publicMockQuestion(q)) as unknown as Record<string, unknown>
      for (const k of ['answer', 'answers', 'correctIndex', 'explanation', 'why', 'exact'])
        expect(k in e, k).toBe(false)
    }
  })
  it('has a stable id from the card, so the renderer shuffles the options the same way each render', () => {
    const a = mockQuestionExercise(publicMockQuestion(choice()))
    const b = mockQuestionExercise(publicMockQuestion(choice()))
    expect(a.id).toBe(b.id)
    expect(a.id).toContain('11')
  })
})

describe('what the renderer emits, as the answer string the server grades', () => {
  it('sends the letter of the original option, whatever order the renderer showed them in', () => {
    const q = choice()
    const pub = publicMockQuestion(q)
    expect(mockAnswerString(pub, { choice: 0 })).toBe('a')
    expect(mockAnswerString(pub, { choice: 3 })).toBe('d')
  })
  it('round-trips through the server grader: the right choice scores and a wrong one does not', () => {
    const pub = publicMockQuestion(choice())
    const correct = mcqCard.content.mcq!.correctIndex
    for (let i = 0; i < pub.options!.length; i++)
      expect(gradeMockAnswer(mcqCard, mockAnswerString(pub, { choice: i })), `option ${i}`).toBe(
        i === correct,
      )
  })
  it('sends typed text as typed, and the server grader accepts any listed answer', () => {
    const pub = publicMockQuestion(typed())
    expect(mockAnswerString(pub, { text: 'Testing Effect ' })).toBe('Testing Effect ')
    expect(gradeMockAnswer(typeinCard, mockAnswerString(pub, { text: 'Testing Effect ' }))).toBe(
      true,
    )
    expect(gradeMockAnswer(typeinCard, mockAnswerString(pub, { text: 'retrieval practice' }))).toBe(
      true,
    )
    expect(gradeMockAnswer(typeinCard, mockAnswerString(pub, { text: 'spacing' }))).toBe(false)
  })
  it('sends an empty string for a question left unanswered', () => {
    expect(mockAnswerString(publicMockQuestion(choice()), undefined)).toBe('')
    expect(mockAnswerString(publicMockQuestion(typed()), undefined)).toBe('')
  })
})

describe('unanswered detection is the renderer’s own', () => {
  it('uses isAnswerReady, so the mock and the exam agree on what "answered" means', () => {
    const c = mockQuestionExercise(publicMockQuestion(choice()))
    const t = mockQuestionExercise(publicMockQuestion(typed()))
    expect(isAnswerReady(c, undefined)).toBe(false)
    expect(isAnswerReady(c, { choice: 0 })).toBe(true)
    expect(isAnswerReady(t, { text: '   ' })).toBe(false)
    expect(isAnswerReady(t, { text: 'x' })).toBe(true)
  })
})

describe('the result screen shows per-question correctness (#3421)', () => {
  const paper = [choice(), typed()]
  it('marks each graded question with the verdict the server sent', () => {
    const rows = mockBreakdownRows(paper, [
      { cardId: 11, correct: true },
      { cardId: 12, correct: false },
    ])
    expect(rows.map((r) => [r.cardId, r.correct])).toEqual([
      [11, true],
      [12, false],
    ])
    expect(rows[0]!.prompt).toBe(paper[0]!.prompt)
  })
  it('leaves out a question the server did not grade, so the list matches the score', () => {
    const rows = mockBreakdownRows(paper, [{ cardId: 11, correct: true }])
    expect(rows).toHaveLength(1)
    expect(rows[0]!.cardId).toBe(11)
  })
  it('keeps the paper order, whatever order the server graded in', () => {
    const rows = mockBreakdownRows(paper, [
      { cardId: 12, correct: false },
      { cardId: 11, correct: true },
    ])
    expect(rows.map((r) => r.cardId)).toEqual([11, 12])
  })
})
