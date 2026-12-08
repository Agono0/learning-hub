import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { counterfactualQueryInputSchema } from '../src/causal/counterfactual-engine'
import {
  crissCrossStepAttemptSchema,
  flexibilityEvaluateInputSchema,
} from '../src/flexibility/cognitive-flexibility-engine'
import {
  PaasMentalEffortInputSchema,
  interactivityAnalysisInputSchema,
} from '../src/interactivity/element-interactivity-engine'

/**
 * The oracles: the three route-input schemas these modules used to export, kept
 * verbatim. Each module now validates by hand behind the same exported name, and
 * each `compare` below holds the two to the same acceptance, the same failing
 * field paths and the same parsed value.
 */
const counterfactualOracle = z.object({
  evidence: z.string(),
  interventions: z.record(z.string(), z.number()),
  targetVariableId: z.string().default('ExamScore'),
})

const crissCrossOracle = z.object({
  caseId: z.string(),
  selectedHat: z.enum([
    'white_hat',
    'red_hat',
    'black_hat',
    'yellow_hat',
    'green_hat',
    'blue_hat',
  ]),
  activeLens: z.enum([
    'mechanistic_technical',
    'socio_economic',
    'ecological_systemic',
    'teleological_ethical',
  ]),
  studentObservations: z.string(),
  identifiedThematicNodeIds: z.array(z.string()),
  diagnosedReductiveTrapIds: z.array(z.string()),
})

const flexibilityOracle = z.object({
  suiteKey: z.string().optional(),
  attempts: z.array(crissCrossOracle).max(100).optional(),
  exportCards: z.boolean().default(false),
})

const paasOracle = z.object({
  effort: z.number().min(1).max(9),
  performance: z.number().min(0).max(100),
})

const interactivityOracle = z.object({
  suiteKey: z.string().optional(),
  extraneousLoadFactor: z.number().min(0).max(3).default(1),
  mentalEffort: z.number().min(1).max(9).optional(),
  performance: z.number().min(0).max(100).optional(),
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

/**
 * One case per mistake, so the comparison is about which field failed and not
 * about how two libraries order several failures at once.
 */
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

const attempt = {
  caseId: 'case-1',
  selectedHat: 'white_hat',
  activeLens: 'mechanistic_technical',
  studentObservations: 'The timings repeat every cycle.',
  identifiedThematicNodeIds: ['node-1'],
  diagnosedReductiveTrapIds: ['additivity_bias'],
}

describe('causal: the counterfactual query schema against the zod schema it replaced', () => {
  it('agrees on acceptance, refusal paths and the parsed query', () => {
    compare('counterfactual', counterfactualOracle, counterfactualQueryInputSchema, [
      {
        name: 'a query with no target variable',
        input: { evidence: 'e', interventions: { a: 1 } },
      },
      {
        name: 'a query with a target variable',
        input: { evidence: 'e', interventions: { a: 1 }, targetVariableId: 'Grade' },
      },
      { name: 'a query with no interventions', input: { evidence: 'e', interventions: {} } },
      {
        name: 'a query with an unknown key, which is dropped',
        input: { evidence: 'e', interventions: { a: 1 }, causalModel: 'linear' },
      },
      { name: 'no evidence', input: { interventions: { a: 1 } } },
      { name: 'no interventions', input: { evidence: 'e' } },
      { name: 'a string intervention value', input: { evidence: 'e', interventions: { a: '1' } } },
      { name: 'a numeric evidence', input: { evidence: 5, interventions: { a: 1 } } },
      {
        name: 'a numeric target variable',
        input: { evidence: 'e', interventions: {}, targetVariableId: 7 },
      },
      { name: 'a NaN intervention', input: { evidence: 'e', interventions: { a: Number.NaN } } },
      {
        name: 'an infinite intervention, which a number accepts',
        input: { evidence: 'e', interventions: { a: Number.POSITIVE_INFINITY } },
      },
      { name: 'a query that is not an object', input: 'e' },
      { name: 'a query that is null', input: null },
    ])
  })
})

describe('flexibility: the step and evaluate schemas against the zod schemas they replaced', () => {
  it('agrees on acceptance, refusal paths and the parsed value', () => {
    compare('criss-cross step', crissCrossOracle, crissCrossStepAttemptSchema, [
      { name: 'a complete step', input: attempt },
      {
        name: 'a step with an unknown key, which is dropped',
        input: { ...attempt, note: 'extra' },
      },
      { name: 'a hat outside the six', input: { ...attempt, selectedHat: 'purple_hat' } },
      { name: 'a lens outside the four', input: { ...attempt, activeLens: 'economic' } },
      { name: 'no case id', input: { ...attempt, caseId: undefined } },
      { name: 'no observations', input: { ...attempt, studentObservations: undefined } },
      {
        name: 'node ids that are not an array',
        input: { ...attempt, identifiedThematicNodeIds: 'node-1' },
      },
      {
        name: 'a node id that is not a string',
        input: { ...attempt, identifiedThematicNodeIds: ['node-1', 2] },
      },
      { name: 'a step that is not an object', input: ['case-1'] },
    ])

    compare('flexibility evaluate', flexibilityOracle, flexibilityEvaluateInputSchema, [
      { name: 'no options at all', input: {} },
      { name: 'a suite key and one step', input: { suiteKey: 'suite-1', attempts: [attempt] } },
      { name: 'cards requested', input: { exportCards: true } },
      {
        name: 'an unknown key, which is dropped',
        input: { suiteKey: 'suite-1', freeze: true },
      },
      { name: 'a numeric suite key', input: { suiteKey: 5 } },
      { name: 'attempts that are not an array', input: { attempts: 'suite-1' } },
      {
        name: 'a step inside the list that fails',
        input: { attempts: [{ ...attempt, caseId: 1 }] },
      },
      { name: 'a non-boolean export flag', input: { exportCards: 'yes' } },
      {
        name: 'more steps than the route takes',
        input: { attempts: Array.from({ length: 101 }, () => attempt) },
      },
      { name: 'options that are not an object', input: 5 },
    ])
  })
})

describe('interactivity: the effort and analysis schemas against the replaced zod schemas', () => {
  it('agrees on acceptance, refusal paths and the parsed value', () => {
    compare('Paas effort', paasOracle, PaasMentalEffortInputSchema, [
      { name: 'a reading inside both windows', input: { effort: 5, performance: 80 } },
      { name: 'the lowest effort', input: { effort: 1, performance: 0 } },
      { name: 'the highest effort', input: { effort: 9, performance: 100 } },
      { name: 'an effort below the window', input: { effort: 0, performance: 80 } },
      { name: 'an effort above the window', input: { effort: 10, performance: 80 } },
      { name: 'a performance above the window', input: { effort: 5, performance: 101 } },
      { name: 'a string effort', input: { effort: '5', performance: 80 } },
      { name: 'no performance', input: { effort: 5 } },
      { name: 'a reading that is not an object', input: null },
    ])

    compare('interactivity analysis', interactivityOracle, interactivityAnalysisInputSchema, [
      { name: 'no options at all', input: {} },
      {
        name: 'every option set',
        input: { suiteKey: 'suite-1', extraneousLoadFactor: 2, mentalEffort: 5, performance: 50 },
      },
      { name: 'a factor outside the window', input: { extraneousLoadFactor: 5 } },
      { name: 'an effort outside the window', input: { mentalEffort: 0 } },
      { name: 'a string performance', input: { performance: '50' } },
      { name: 'a numeric suite key', input: { suiteKey: 5 } },
      { name: 'an unknown key, which is dropped', input: { mentalEffort: 5, load: 2 } },
      { name: 'options that are not an object', input: [] },
    ])
  })
})
