/**
 * The exam questions a learner's browser receives must not carry the answer.
 *
 * GET used to return the exercise rows whole, `answer` and `explanation` included, so the
 * graded key was in the page's payload before the learner had answered anything. The
 * projection in the route removes it; grading still reads the stored row server-side, and
 * the explanation comes back with the graded result instead.
 *
 * These are checks on the projection itself rather than on the HTTP round trip, because
 * the leak is a property of the object that leaves the route.
 */
import { describe, expect, it } from 'vitest'
import { publicExercise } from '@/server/handlers/curriculum/courses/[id]/exam/route'
import type { Exercise } from '@learning-hub/core/practice'

// The row as stored, kept as a plain object so its own fields can be asserted on; `Exercise` is a
// union and does not expose `options` on every member.
const mcqRow = {
  type: 'mcq',
  prompt: 'Which index does a primary key use?',
  options: ['A clustered one', 'A heap', 'None'],
  answer: 0,
  why: ['Correct.', 'No.', 'No.'],
  explanation: 'A primary key is the clustered index in most engines.',
}
const mcq = mcqRow as unknown as Exercise

describe('the exam question projection', () => {
  it('drops the graded answer and the worked explanation', () => {
    const out = publicExercise(mcq) as unknown as Record<string, unknown>
    expect(out.answer).toBeUndefined()
    expect(out.why).toBeUndefined()
    expect(out.explanation).toBeUndefined()
  })

  it('keeps the question itself', () => {
    const out = publicExercise(mcq) as unknown as Record<string, unknown>
    expect(out.prompt).toBe(mcqRow.prompt)
    expect(out.options).toEqual(mcqRow.options)
    expect(out.type).toBe('mcq')
  })

  it('drops every other answer-bearing field the schema allows', () => {
    const multi = {
      type: 'multi',
      prompt: 'Pick the indexes',
      options: ['a', 'b', 'c'],
      answers: [0, 2],
    } as unknown as Exercise
    const code = {
      type: 'code',
      prompt: 'Write it',
      language: 'ts',
      solution: 'return 1',
    } as unknown as Exercise
    const freetext = {
      type: 'freetext',
      prompt: 'Explain it',
      rubric: ['names the index'],
      modelAnswer: 'The primary key is the clustered index.',
    } as unknown as Exercise

    for (const exercise of [multi, code, freetext]) {
      const out = publicExercise(exercise) as unknown as Record<string, unknown>
      expect(out.answers).toBeUndefined()
      expect(out.solution).toBeUndefined()
      expect(out.modelAnswer).toBeUndefined()
    }
  })

  it('does not mutate the row it was given', () => {
    const before = JSON.stringify(mcqRow)
    publicExercise(mcq)
    expect(JSON.stringify(mcq)).toBe(before)
  })
})
