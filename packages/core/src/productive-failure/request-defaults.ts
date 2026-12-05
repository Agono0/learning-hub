/**
 * @file request-defaults.ts
 * @description The stand-in chain behind POST /api/productive-failure, and the record of which
 * stand-ins a request actually used.
 *
 * A bare POST returns meaningful-looking metrics computed from scenario exemplars and constants.
 * Those are not a learner's scores, so the handler reports every substitution (`substituted`) and
 * an unknown scenario id (`scenarioFallback`) and a caller can refuse to show them as real.
 */

import {
  getCanonicalPFScenarios,
  getPFScenarioById,
  type CalculatePFMetricsParams,
  type ImpasseAnalysis,
  type PFScenario,
  type StudentGeneratedRepresentation,
} from './pf-engine'

export const DEFAULT_PF_SCENARIO_ID = 'pf-variance-dispersion'

export type PFSubstitutedInput =
  'representations' | 'impasse' | 'consolidationRatings' | 'transferResults'

export interface PFRequestInputs {
  representations?: StudentGeneratedRepresentation[]
  impasse?: ImpasseAnalysis
  consolidationRatings?: CalculatePFMetricsParams['consolidationRatings']
  transferResults?: CalculatePFMetricsParams['transferResults']
}

export interface ResolvedPFRequest {
  scenario: PFScenario
  /** True when `scenarioId` matched no scenario and the first canonical one was used. */
  scenarioFallback: boolean
  params: CalculatePFMetricsParams
  /** The inputs the caller did not supply, in a fixed order. Empty means nothing was invented. */
  substituted: PFSubstitutedInput[]
}

/** The scenario for an id; an unknown id falls back to the first canonical scenario. */
export function resolvePFScenario(scenarioId: string): {
  scenario: PFScenario
  scenarioFallback: boolean
} {
  const found = getPFScenarioById(scenarioId)
  if (found) return { scenario: found, scenarioFallback: false }
  return { scenario: getCanonicalPFScenarios()[0], scenarioFallback: true }
}

/** Fill every missing input with its stand-in, per field, and say which ones were filled. */
export function resolvePFRequest(scenarioId: string, inputs: PFRequestInputs): ResolvedPFRequest {
  const { scenario, scenarioFallback } = resolvePFScenario(scenarioId)
  const substituted: PFSubstitutedInput[] = []

  let representations = inputs.representations
  if (!representations || representations.length === 0) {
    representations = scenario.exemplarStudentRepresentations.slice(0, 2)
    substituted.push('representations')
  }

  let impasse = inputs.impasse
  if (!impasse) {
    impasse = {
      impasseEncountered: true,
      failureModeIdentified: 'Boundary distribution breakdown',
      boundaryConditionsTested: ['Outliers', 'Zeros'],
      knowledgeGapArticulated: 'Need canonical invariant mapping',
      affectiveImpasseRating: 4,
      impasseDepthScore: 75,
    }
    substituted.push('impasse')
  }

  let consolidationRatings = inputs.consolidationRatings
  if (!consolidationRatings) {
    consolidationRatings = { featureAlignment: 80, parameterMapping: 80, invariantGrasp: 80 }
    substituted.push('consolidationRatings')
  }

  let transferResults = inputs.transferResults
  if (!transferResults) {
    transferResults = [
      { probeId: scenario.transferProbes[0].probeId, isCorrect: true, confidence: 4 },
    ]
    substituted.push('transferResults')
  }

  return {
    scenario,
    scenarioFallback,
    params: { representations, impasse, consolidationRatings, transferResults },
    substituted,
  }
}
