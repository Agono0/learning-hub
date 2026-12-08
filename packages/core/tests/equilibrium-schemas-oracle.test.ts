import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  calibratedProbabilityPredictionSchema,
  equilibriumEvaluateInputSchema,
  equilibriumSessionStateSchema,
} from '../src/equilibrium/reflective-equilibrium-engine'

/**
 * The oracles: the three equilibrium schemas this module used to export, kept
 * verbatim. Each now validates by hand behind the same exported name, and each
 * `compare` holds the two to the same acceptance, the same failing field paths
 * in the same order, and the same parsed value.
 */
const predictionOracle = z.object({
  propositionId: z.string(),
  propositionText: z.string(),
  subjectiveConfidence: z.number().min(0.5).max(1),
  actualOutcome: z.boolean(),
  domainContext: z.string(),
})

const sessionStateOracle = z
  .object({
    suiteId: z.string(),
    resolvedTriadStrategies: z.record(
      z.string(),
      z.enum(['revise_principle', 'override_judgment', 'reformulate_theory']),
    ),
    recordedPredictions: z.array(predictionOracle).default([]),
  })
  .strict()

const evaluateOracle = z.object({
  suiteKey: z.string().optional(),
  sessionState: sessionStateOracle.optional(),
  exportCards: z.boolean().default(false),
})

interface Validator<T> {
  safeParse(
    raw: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: readonly { path: readonly PropertyKey[] }[] } }
}

function pathsOf(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return issues.map((issue) => issue.path.map(String).join('.')).join('|')
}

function compare<T>(
  label: string,
  oracle: Validator<T>,
  actual: Validator<T>,
  cases: { name: string; input: unknown }[],
): void {
  for (const { name, input } of cases) {
    const expected = oracle.safeParse(input)
    const got = actual.safeParse(input)
    expect(got.success, `${label}: ${name}`).toBe(expected.success)
    if (expected.success && got.success) {
      expect(got.data, `${label}: ${name}`).toEqual(expected.data)
    } else if (!expected.success && !got.success) {
      expect(pathsOf(got.error.issues), `${label}: ${name}`).toBe(pathsOf(expected.error.issues))
    }
  }
}

const prediction = {
  propositionId: 'p-1',
  propositionText: 'Retrieval beats rereading.',
  subjectiveConfidence: 0.8,
  actualOutcome: true,
  domainContext: 'study',
}

const state = {
  suiteId: 'suite-1',
  resolvedTriadStrategies: { 'triad-1': 'revise_principle' },
}

describe('equilibrium: the three schemas against the zod schemas they replaced', () => {
  it('agrees on the prediction schema', () => {
    compare('prediction', predictionOracle, calibratedProbabilityPredictionSchema, [
      { name: 'a complete prediction', input: prediction },
      { name: 'an unknown key, which is dropped', input: { ...prediction, note: 'x' } },
      { name: 'the lowest confidence', input: { ...prediction, subjectiveConfidence: 0.5 } },
      { name: 'the highest confidence', input: { ...prediction, subjectiveConfidence: 1 } },
      {
        name: 'a confidence below the window',
        input: { ...prediction, subjectiveConfidence: 0.4 },
      },
      {
        name: 'a confidence above the window',
        input: { ...prediction, subjectiveConfidence: 1.5 },
      },
      { name: 'a NaN confidence', input: { ...prediction, subjectiveConfidence: Number.NaN } },
      { name: 'an infinite confidence', input: { ...prediction, subjectiveConfidence: Infinity } },
      { name: 'a string outcome', input: { ...prediction, actualOutcome: 'yes' } },
      { name: 'no proposition id', input: { ...prediction, propositionId: undefined } },
      { name: 'a prediction that is not an object', input: [] },
    ])
  })

  it('agrees on the strict session state', () => {
    compare('session state', sessionStateOracle, equilibriumSessionStateSchema, [
      { name: 'a state with no predictions, which fill empty', input: state },
      {
        name: 'a state with one prediction',
        input: { ...state, recordedPredictions: [prediction] },
      },
      { name: 'an unknown key at the root', input: { ...state, extra: true } },
      { name: 'an unknown strategy', input: { ...state, resolvedTriadStrategies: { t: 'nope' } } },
      { name: 'strategies that are not a record', input: { ...state, resolvedTriadStrategies: 5 } },
      {
        name: 'predictions that are not an array',
        input: { ...state, recordedPredictions: 'none' },
      },
      {
        name: 'a prediction inside the list that fails',
        input: { ...state, recordedPredictions: [{ ...prediction, actualOutcome: 1 }] },
      },
      { name: 'no suite id', input: { resolvedTriadStrategies: {} } },
      { name: 'a state that is not an object', input: 'suite-1' },
    ])
  })

  it('agrees on the evaluation input, including the nested state', () => {
    compare('evaluate input', evaluateOracle, equilibriumEvaluateInputSchema, [
      { name: 'no options at all', input: {} },
      { name: 'a suite key and a state', input: { suiteKey: 'suite-1', sessionState: state } },
      { name: 'cards requested', input: { exportCards: true } },
      { name: 'an unknown key, which is dropped', input: { suiteKey: 'suite-1', deep: true } },
      { name: 'a numeric suite key', input: { suiteKey: 5 } },
      {
        name: 'a state with an unknown key, named through the parent',
        input: { sessionState: { ...state, extra: true } },
      },
      {
        name: 'a bad field and an unknown key, in that order',
        input: { suiteKey: 5, sessionState: { ...state, extra: true } },
      },
      { name: 'a non-boolean export flag', input: { exportCards: 'yes' } },
      { name: 'options that are not an object', input: null },
    ])
  })
})
