import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  CANONICAL_FEEDBACK_SCENARIOS,
  parseFeedbackScenario,
  validateFeedbackScenario,
} from '../src/feedback-studio/content'

// Oracle: the zod definitions this change removed, copied verbatim.
const ScenarioOptionSchemaOracle = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  isCorrect: z.boolean(),
  misconceptionTag: z.string().optional(),
  feedback: z.object({
    task: z.string().min(1),
    process: z.string().min(1),
    selfRegulation: z.string().min(1),
  }),
})
const ScenarioSchemaOracle = z.object({
  id: z.string().min(1),
  domain: z.string().min(1),
  concept: z.string().min(1),
  difficulty: z.number().int().min(1).max(5),
  stem: z.string().min(1),
  options: z.array(ScenarioOptionSchemaOracle).min(2),
  explanation: z.string().min(1),
})

const option = (patch: Record<string, unknown> = {}): unknown => ({
  id: 'o1',
  text: 'One',
  isCorrect: false,
  feedback: { task: 't', process: 'p', selfRegulation: 's' },
  ...patch,
})
const scenario = (patch: Record<string, unknown> = {}): unknown => ({
  id: 's1',
  domain: 'math',
  concept: 'fractions',
  difficulty: 3,
  stem: 'Stem',
  options: [option({ id: 'o1' }), option({ id: 'o2', isCorrect: true })],
  explanation: 'Because',
  ...patch,
})
const without = (key: string): unknown => {
  const copy = scenario() as Record<string, unknown>
  delete copy[key]
  return copy
}

const CASES: unknown[] = [
  scenario(),
  scenario({ options: [option({ id: 'o1' }), option({ id: 'o2', misconceptionTag: 'tag' })] }),
  scenario({ extra: 1 }),
  scenario({ options: [{ ...(option() as object), extra: 1 }, option({ id: 'o2' })] }),
  'x',
  null,
  {},
  without('id'),
  without('domain'),
  without('concept'),
  without('difficulty'),
  without('stem'),
  without('options'),
  without('explanation'),
  scenario({ id: '' }),
  scenario({ domain: '' }),
  scenario({ difficulty: 0 }),
  scenario({ difficulty: 6 }),
  scenario({ difficulty: 2.5 }),
  scenario({ difficulty: '3' }),
  scenario({ difficulty: NaN }),
  scenario({ options: [] }),
  scenario({ options: [option()] }),
  scenario({ options: {} }),
  scenario({ options: ['x', option()] }),
  scenario({ options: [option({ id: '' }), option({ id: 'o2' })] }),
  scenario({ options: [option({ text: '' }), option({ id: 'o2' })] }),
  scenario({ options: [option({ isCorrect: 'yes' }), option({ id: 'o2' })] }),
  scenario({ options: [option({ misconceptionTag: 3 }), option({ id: 'o2' })] }),
  scenario({ options: [option({ misconceptionTag: null }), option({ id: 'o2' })] }),
  scenario({ options: [option({ feedback: {} }), option({ id: 'o2' })] }),
  scenario({ options: [option({ feedback: { task: 't', process: 'p' } }), option({ id: 'o2' })] }),
  scenario({
    options: [
      option({ feedback: { task: 't', process: 'p', selfRegulation: '' } }),
      option({ id: 'o2' }),
    ],
  }),
  scenario({ options: [option({ feedback: 'x' }), option({ id: 'o2' })] }),
  scenario({
    options: [
      option({ feedback: { task: 't', process: 'p', selfRegulation: 's', extra: 1 } }),
      option({ id: 'o2' }),
    ],
  }),
]

describe('ScenarioSchema conversion', () => {
  it.each(CASES.map((c, i) => [`case ${i}: ${JSON.stringify(c) ?? String(c)}`, c] as const))(
    'agrees with the zod oracle on %s',
    (_label, input) => {
      const oracle = ScenarioSchemaOracle.safeParse(input)
      const ours = validateFeedbackScenario(input)
      expect('issues' in ours).toBe(!oracle.success)
      if (oracle.success) {
        expect(ours).toEqual({ data: oracle.data })
      } else {
        const issues = (ours as { issues: { path: (string | number)[]; message: string }[] }).issues
        expect(issues.map((i) => ({ path: i.path, message: i.message }))).toEqual(
          oracle.error.issues.map((i) => ({ path: i.path, message: i.message })),
        )
      }
    },
  )

  it('parses every scenario in the canonical bank, and agrees with the oracle on each', () => {
    expect(CANONICAL_FEEDBACK_SCENARIOS.length).toBeGreaterThan(0)
    for (const stored of CANONICAL_FEEDBACK_SCENARIOS) {
      expect(validateFeedbackScenario(stored)).toEqual({ data: stored })
      expect(ScenarioSchemaOracle.parse(stored)).toEqual(stored)
    }
  })

  it('throws from parseFeedbackScenario with the failing paths', () => {
    expect(parseFeedbackScenario(scenario()).id).toBe('s1')
    expect(() => parseFeedbackScenario(scenario({ difficulty: 9 }))).toThrow(
      /difficulty: Too big: expected number to be <=5/,
    )
  })
})
