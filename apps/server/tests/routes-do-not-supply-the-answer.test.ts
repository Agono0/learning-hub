/**
 * #5850: the route filled the model's inputs from its own defaults, then reported the result as the
 * caller's. Four sites were named; `pi/evaluate` was fixed first (6c17c936f). These pin the three
 * that were left:
 *
 * - `/cognitive/causal/counterfactual` tested admissibility against a literal `['Aptitude']` and fell
 *   back to an intervention named `StudyHours` when the caller sent none.
 * - `/cognitive/contrasting/evaluate` sorted the variants by `outcomeValue` and passed the true
 *   gradient in as the learner's ranking, so an empty body scored a perfect `rankingAccuracy`.
 * - `/cognitive/system-dynamics/evaluate` defaulted `identifiedArchetype` to the correct archetype for
 *   the default scenario, and `predictedBehavior` to a value that adds ten points to it.
 *
 * The rule the tests pin: a field the caller did not send is not an answer the caller gave. The
 * schema refuses it, and the refusal names the field.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prototypeExemplarRouteJson } from '../src/routes'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-answer-')), 'db.sqlite')

const counterfactual = {
  evidence: { StudyHours: 6, PriorKnowledge: 45, ExamScore: 50 },
  interventions: { StudyHours: 20 },
  targetVariableId: 'ExamScore',
}

const ranking = [
  'cyl-balsa-disc',
  'cyl-hollow-steel',
  'cyl-oak-block',
  'cyl-neutral-gel',
  'cyl-aluminum-rod',
  'cyl-lead-bullet',
]

describe('counterfactual: the adjustment set is the caller\'s', () => {
  it('refuses a body with no adjustment set instead of testing a literal one', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/causal/counterfactual',
      counterfactual,
    )
    expect(status).toBe(400)
    expect(JSON.stringify(data)).toContain('adjustmentSet')
  })

  it('refuses an empty intervention map instead of substituting StudyHours', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/causal/counterfactual',
      { ...counterfactual, interventions: {}, adjustmentSet: [] },
    )
    expect(status).toBe(400)
    expect(JSON.stringify(data)).toContain('interventions')
  })

  it('answers a counterfactual that names its own adjustment set', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/causal/counterfactual',
      { ...counterfactual, adjustmentSet: ['PriorKnowledge'] },
    )
    expect(status).toBe(200)
    expect(data.ok).toBe(true)
  })
})

describe('contrasting: the ranking is the caller\'s', () => {
  it('refuses a body with no ranking instead of ranking the variants by outcome', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/contrasting/evaluate',
      { setId: 'set-density-buoyancy' },
    )
    expect(status).toBe(400)
    expect(JSON.stringify(data)).toContain('variantRankings')
  })

  it('refuses an empty ranking', async () => {
    const { status } = await prototypeExemplarRouteJson('POST', '/cognitive/contrasting/evaluate', {
      setId: 'set-density-buoyancy',
      variantRankings: [],
    })
    expect(status).toBe(400)
  })

  it('scores the ranking the caller sent', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/contrasting/evaluate',
      { setId: 'set-density-buoyancy', variantRankings: ranking },
    )
    expect(status).toBe(200)
    expect(data.ok).toBe(true)
  })
})

describe('system dynamics: the archetype and the prediction are the caller\'s', () => {
  it('refuses a body with no archetype instead of defaulting to the correct one', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/system-dynamics/evaluate',
      { scenarioId: 'climate-permafrost-methane' },
    )
    expect(status).toBe(400)
    expect(JSON.stringify(data)).toContain('identifiedArchetype')
  })

  it('refuses an archetype with no predicted behaviour', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/system-dynamics/evaluate',
      { scenarioId: 'climate-permafrost-methane', identifiedArchetype: 'limits_to_growth' },
    )
    expect(status).toBe(400)
    expect(JSON.stringify(data)).toContain('predictedBehavior')
  })

  it('scores an archetype and a prediction the caller sent', async () => {
    const { status, data } = await prototypeExemplarRouteJson(
      'POST',
      '/cognitive/system-dynamics/evaluate',
      {
        scenarioId: 'climate-permafrost-methane',
        identifiedArchetype: 'limits_to_growth',
        predictedBehavior: 'overshoot_and_collapse',
      },
    )
    expect(status).toBe(200)
    expect(data.evaluation).toBeDefined()
  })
})
