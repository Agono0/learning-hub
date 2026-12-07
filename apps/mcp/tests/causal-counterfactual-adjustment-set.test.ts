/**
 * #5850, MCP half: the counterfactual tool conditioned on a set nobody chose.
 *
 * `causal_counterfactual_simulate` passed the literal `['Aptitude']` to `checkDSeparation` and
 * `evaluateBackdoorAdmissibility` whatever the caller asked, and fell back to `StudyHours` when the
 * caller named no intervention. So `isBackdoorAdmissible` and `dSeparationPathsEvaluated` answered
 * "is {Aptitude} admissible" for every request, and a caller naming no intervention got a
 * counterfactual about `do(StudyHours = ...)`.
 *
 * The assertions below compare the tool's answer with the engine called on the same set the caller
 * named, so they fail if the tool supplies a set of its own. This file was written by reading the
 * tree and has not been run: CI is where it executes.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  checkDSeparation,
  createStandardEducationSCM,
  evaluateBackdoorAdmissibility,
} from '@learning-hub/core'
import { advancedLearningTools } from '../src/tools/advanced-learning'

const tool = advancedLearningTools.find((t) => t.name === 'causal_counterfactual_simulate')
if (!tool) throw new Error('causal_counterfactual_simulate is not registered')

const evidence = { StudyHours: 6, PriorKnowledge: 45, ExamScore: 48 }
const model = createStandardEducationSCM()

function parse(args: Record<string, unknown>) {
  return z.object(tool!.inputSchema as unknown as z.ZodRawShape).parse(args)
}

async function call(args: Record<string, unknown>) {
  const envelope = (await tool!.handler(parse(args) as never)) as unknown as {
    content: { text: string }[]
  }
  return JSON.parse(envelope.content[0]!.text) as {
    factualValue: number
    isBackdoorAdmissible: boolean
    dSeparationPathsEvaluated: number
    adjustmentSet: string[]
  }
}

describe('causal_counterfactual_simulate conditions on the set the caller named', () => {
  it('answers for the caller-supplied set, not for [Aptitude]', async () => {
    const data = await call({
      evidence,
      interventions: { StudyHours: 18 },
      targetVariableId: 'ExamScore',
      adjustmentSet: ['PriorKnowledge'],
    })
    const expectedBackdoor = evaluateBackdoorAdmissibility(model, 'StudyHours', 'ExamScore', [
      'PriorKnowledge',
    ])
    const expectedDsep = checkDSeparation(model, 'StudyHours', 'ExamScore', ['PriorKnowledge'])

    expect(data.adjustmentSet).toEqual(['PriorKnowledge'])
    expect(data.isBackdoorAdmissible).toBe(expectedBackdoor.isAdmissible)
    expect(data.dSeparationPathsEvaluated).toBe(expectedDsep.paths.length)
  })

  it('takes an empty array as the caller choosing no adjustment set', async () => {
    const data = await call({
      evidence,
      interventions: { StudyHours: 18 },
      targetVariableId: 'ExamScore',
      adjustmentSet: [],
    })
    const expectedBackdoor = evaluateBackdoorAdmissibility(model, 'StudyHours', 'ExamScore', [])

    expect(data.adjustmentSet).toEqual([])
    expect(data.isBackdoorAdmissible).toBe(expectedBackdoor.isAdmissible)
  })

  it('refuses a request that names no intervention instead of simulating do(StudyHours = ...)', () => {
    expect(() =>
      parse({ evidence, interventions: {}, targetVariableId: 'ExamScore', adjustmentSet: [] }),
    ).toThrow(/at least one intervention/)
  })

  it('refuses a request that names no adjustment set, rather than choosing one', () => {
    expect(() =>
      parse({ evidence, interventions: { StudyHours: 18 }, targetVariableId: 'ExamScore' }),
    ).toThrow()
  })
})
