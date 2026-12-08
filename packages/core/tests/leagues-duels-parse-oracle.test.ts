import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { DuelAnswerSchema, DuelPromptSchema, DuelSchema } from '../src/leagues/duels'

/**
 * The oracle: the three schemas this module used to export, kept verbatim, put
 * through the same inputs as the validators that replaced them. Acceptance must
 * match, the fields a refusal names must match in order, and an accepted input
 * must parse to a deep-equal object - which is what proves the two default
 * fills still fill.
 */
const oraclePrompt = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  answers: z.array(z.string().min(1)).min(1),
})

const oracleAnswer = z.object({
  promptId: z.string().min(1),
  answer: z.string(),
  elapsedMs: z.number().nonnegative(),
})

const oracleDuel = z.object({
  id: z.string().min(1),
  playerA: z.string().min(1),
  playerB: z.string().min(1),
  prompts: z.array(oraclePrompt).min(1).max(50),
  answersA: z.array(oracleAnswer).default([]),
  answersB: z.array(oracleAnswer).default([]),
  createdAt: z.string().min(1),
})

const prompt = {
  id: 'p1',
  question: 'What does the citric acid cycle produce per turn?',
  answers: ['NADH, FADH2 and GTP'],
}

const promptCases: { name: string; input: unknown }[] = [
  { name: 'a complete prompt', input: prompt },
  {
    name: 'a prompt with two accepted answers',
    input: { ...prompt, answers: ['GTP', 'guanosine triphosphate'] },
  },
  { name: 'a prompt with an unknown key', input: { ...prompt, hint: 'dropped' } },
  { name: 'a prompt with an empty id', input: { ...prompt, id: '' } },
  { name: 'a prompt with a numeric id', input: { ...prompt, id: 1 } },
  { name: 'a prompt with no question', input: { id: 'p1', answers: ['x'] } },
  { name: 'a prompt with no answers', input: { id: 'p1', question: 'q' } },
  { name: 'a prompt with an empty answer list', input: { ...prompt, answers: [] } },
  { name: 'a prompt with an empty answer', input: { ...prompt, answers: [''] } },
  { name: 'a prompt whose answers are not strings', input: { ...prompt, answers: [7] } },
  { name: 'a prompt that is not an object', input: 'p1' },
  { name: 'a prompt that is null', input: null },
]

const answer = { promptId: 'p1', answer: 'GTP', elapsedMs: 4200 }

const answerCases: { name: string; input: unknown }[] = [
  { name: 'a complete answer', input: answer },
  { name: 'an empty answer text, which is allowed', input: { ...answer, answer: '' } },
  { name: 'a zero elapsed time', input: { ...answer, elapsedMs: 0 } },
  { name: 'a fractional elapsed time', input: { ...answer, elapsedMs: 12.5 } },
  { name: 'a negative elapsed time', input: { ...answer, elapsedMs: -1 } },
  { name: 'a string elapsed time', input: { ...answer, elapsedMs: '4200' } },
  { name: 'an infinite elapsed time', input: { ...answer, elapsedMs: Number.POSITIVE_INFINITY } },
  { name: 'a NaN elapsed time', input: { ...answer, elapsedMs: Number.NaN } },
  { name: 'an empty prompt id', input: { ...answer, promptId: '' } },
  { name: 'an answer with an unknown key', input: { ...answer, correct: true } },
  { name: 'an answer that is not an object', input: [] },
]

const duel = {
  id: 'duel-1',
  playerA: 'ahmed',
  playerB: 'abdelrhman',
  prompts: [prompt],
  createdAt: '2026-12-08T00:00:00.000Z',
}

const duelCases: { name: string; input: unknown }[] = [
  { name: 'a duel with no answer lists, which fills both', input: duel },
  {
    name: 'a duel with explicit empty answer lists',
    input: { ...duel, answersA: [], answersB: [] },
  },
  {
    name: 'a duel with undefined answer lists',
    input: { ...duel, answersA: undefined, answersB: undefined },
  },
  {
    name: 'a duel with one answer on each side',
    input: {
      ...duel,
      answersA: [answer],
      answersB: [{ ...answer, answer: 'GTP ', elapsedMs: 5000 }],
    },
  },
  { name: 'a duel with an unknown key', input: { ...duel, seed: 3 } },
  { name: 'a duel with no prompts', input: { ...duel, prompts: [] } },
  {
    name: 'a duel with fifty-one prompts',
    input: { ...duel, prompts: Array.from({ length: 51 }, () => prompt) },
  },
  { name: 'a duel with a broken prompt', input: { ...duel, prompts: [{ ...prompt, id: '' }] } },
  {
    name: 'a duel with a broken answer',
    input: { ...duel, answersA: [{ ...answer, elapsedMs: -5 }] },
  },
  { name: 'a duel whose answer list is not an array', input: { ...duel, answersA: 'none' } },
  {
    name: 'a duel with no createdAt',
    input: { id: 'duel-1', playerA: 'a', playerB: 'b', prompts: [prompt] },
  },
  { name: 'a duel that is not an object', input: 42 },
]

function pathsOf(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return issues.map((issue) => issue.path.map(String).join('.')).join('|')
}

describe('leagues/duels: the validators against the zod schemas they replaced', () => {
  it('agrees on every prompt case', () => {
    for (const { name, input } of promptCases) {
      const expected = oraclePrompt.safeParse(input)
      const actual = DuelPromptSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('agrees on every answer case', () => {
    for (const { name, input } of answerCases) {
      const expected = oracleAnswer.safeParse(input)
      const actual = DuelAnswerSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('agrees on every duel case', () => {
    for (const { name, input } of duelCases) {
      const expected = oracleDuel.safeParse(input)
      const actual = DuelSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('fills both answer lists rather than dropping them', () => {
    const parsed = DuelSchema.parse(duel)
    expect(parsed.answersA).toEqual([])
    expect(parsed.answersB).toEqual([])
    expect(parsed.prompts).toHaveLength(1)
  })

  it('throws on a duel with no prompts and on a prompt with no answers', () => {
    expect(() => DuelSchema.parse({ ...duel, prompts: [] })).toThrow()
    expect(() => DuelPromptSchema.parse({ ...prompt, answers: [] })).toThrow()
  })
})
