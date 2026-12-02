import { describe, expect, it } from 'vitest'
import {
  bridgeCausalToCurriculum,
  createStandardEducationSCM,
  evaluateCounterfactual,
  evaluateDiagnosticResponses,
} from '../src/causal/counterfactual-engine'

const scm = createStandardEducationSCM()

describe('44.4 causal counterfactuals: evidence is clamped before abduction', () => {
  it('clamps evidence outside a variable domain and records what it clamped', () => {
    const result = evaluateCounterfactual(scm, {
      modelId: scm.id,
      // StudyHours is declared 0..40 and Aptitude 0..100.
      evidence: { Aptitude: -20, StudyHours: 99, SleepRest: 50, ExamScore: 60 },
      interventions: { StudyHours: 20 },
      targetVariableId: 'ExamScore',
    })

    expect(result.evidenceClamped).toEqual({
      Aptitude: { requested: -20, used: 0 },
      StudyHours: { requested: 99, used: 40 },
    })
    expect(result.exogenousStates.Aptitude).toBe(0)
    expect(result.exogenousStates.StudyHours).toBe(40)
    expect(result.narrativeExplanation).toContain('clamped before abduction')
  })

  it('leaves in-range evidence untouched and reports no clamps', () => {
    const result = evaluateCounterfactual(scm, {
      modelId: scm.id,
      evidence: { Aptitude: 50, StudyHours: 5, SleepRest: 50, ExamScore: 50 },
      interventions: { StudyHours: 20 },
      targetVariableId: 'ExamScore',
    })

    expect(result.evidenceClamped).toEqual({})
    expect(result.factualValue).toBe(50)
    expect(result.narrativeExplanation).not.toContain('clamped before abduction')
  })
})

describe('44.4 causal counterfactuals: diagnosis bookkeeping', () => {
  it('reports each misconception code once even when two answers share it', () => {
    const assessment = evaluateDiagnosticResponses({
      p1_confounding_aptitude: 'opt1_confounding_neglect',
      p2_collider_fatigue: 'opt2_confounding',
      p3_counterfactual_abduction: 'opt3_assoc_only',
    })

    expect(assessment.diagnosedMisconceptions).toEqual(['CONFOUNDING_NEGLECT'])
    expect(assessment.overallMasteryScore).toBe(0)
  })

  it('pins the transfer multiplier rounding at full L3 mastery', () => {
    const bridge = bridgeCausalToCurriculum(0.75, 100, 'L3_COUNTERFACTUAL')

    expect(bridge.transferMultiplier).toBe(1.23)
    expect(bridge.modulatedMastery).toBe(0.92)
  })
})
