/**
 * An unanswered question in a real exam scores zero. The path under test is the real one: what the
 * exam page sends for an untouched question (`answers[i] ?? defaultAnswer(e) ?? null`, as in
 * app/courses/exam/page.tsx), graded by the route's own `gradeExercise`. Nothing here is stubbed.
 */
import { describe, expect, it } from 'vitest'
import { gradeExercise } from '@learning-hub/core/practice'
import type { Exercise } from '@learning-hub/core/practice'
import { defaultAnswer } from '../src/ui/exercises/inputs'

const base = { prompt: 'Q' }
const exercises: Exercise[] = [
  { ...base, type: 'mcq', options: ['a', 'b', 'c'], answer: 1 },
  { ...base, type: 'multi', options: ['a', 'b', 'c', 'd'], answers: [0, 2] },
  { ...base, type: 'truefalse', answer: false },
  { ...base, type: 'numeric', answer: 0 },
  { ...base, type: 'typein', answers: ['x'] },
  { ...base, type: 'cloze', text: 'A {{b}} and {{c}}.' },
  { ...base, type: 'ordering', items: ['one', 'two', 'three', 'four'] },
  { ...base, type: 'parsons', lines: ['a', 'b', 'c'] },
  {
    ...base,
    type: 'matching',
    pairs: [
      { left: 'l1', right: 'r1' },
      { left: 'l2', right: 'r2' },
    ],
  },
  {
    ...base,
    type: 'categorize',
    categories: [
      { name: 'X', items: ['i1'] },
      { name: 'Y', items: ['i2'] },
    ],
  },
  { ...base, type: 'freetext', rubric: ['point'] },
  { ...base, type: 'code', language: 'javascript', starter: '', tests: [] },
] as unknown as Exercise[]

const scoreOf = (e: Exercise, sent: unknown) => gradeExercise(e, sent).score

describe('an unanswered exam question scores zero', () => {
  for (const e of exercises) {
    it(`${e.type}: untouched, as the exam page sends it`, () => {
      expect(scoreOf(e, defaultAnswer(e) ?? null)).toBe(0)
    })
    it(`${e.type}: missing or null in the answers array`, () => {
      expect(scoreOf(e, undefined)).toBe(0)
      expect(scoreOf(e, null)).toBe(0)
    })
  }

  it('every exercise type is covered', () => {
    const types = new Set(exercises.map((e) => e.type))
    expect(types.size).toBe(12)
  })
})

describe('an empty answer of the right shape scores zero', () => {
  const empty: Record<string, unknown> = {
    multi: { choices: [] },
    cloze: { blanks: [] },
    parsons: { lines: [] },
    matching: { pairs: [] },
    categorize: { placements: {} },
    typein: { text: '' },
  }
  for (const e of exercises.filter((x) => x.type in empty)) {
    it(`${e.type}: empty`, () => {
      expect(scoreOf(e, empty[e.type])).toBe(0)
    })
  }
})

describe('multi: the rule is "nothing chosen scores zero", not "anything imperfect scores zero"', () => {
  const multi = exercises.find((e) => e.type === 'multi')! // 4 options, correct are 0 and 2
  it('one correct and one wrong option still earns partial credit', () => {
    const s = scoreOf(multi, { choices: [0, 1] })
    expect(s).toBeGreaterThan(0)
    expect(s).toBeLessThan(1)
  })
  it('one correct option alone still earns partial credit', () => {
    const s = scoreOf(multi, { choices: [0] })
    expect(s).toBeGreaterThan(0)
    expect(s).toBeLessThan(1)
  })
  it('only wrong options chosen is still graded, not special-cased', () => {
    expect(scoreOf(multi, { choices: [1, 3] })).toBe(0)
  })
  it('exactly the right options score full marks', () => {
    expect(scoreOf(multi, { choices: [0, 2] })).toBe(1)
  })
})
