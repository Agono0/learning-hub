/**
 * Schemas and validators for `cognitive-forcing-engine` — split out so importing the
 * logic does not pull zod into every route that reaches it.
 */
import { CANONICAL_COGNITIVE_BIAS_CATALOG } from './content'
import type { FSRSDebiasingCard } from './cognitive-forcing-engine'

export type MindSystem =
  | 'autonomous_mind' // System 1: heuristic, associative, effortless, rapid
  | 'algorithmic_mind' // System 2: cognitive decoupling, hypothetical simulation, rule application
  | 'reflective_mind' // System 2: epistemic vigilance, cognitive override, rationality dispositions

export type CognitiveBiasType =
  | 'premature_closure' // Ceasing diagnostic enquiry once a plausible answer is reached
  | 'anchoring_adjustment' // Disproportionate reliance on initial presentation data
  | 'search_satisficing' // Settling on the first acceptable solution found, ignoring superior ones
  | 'confirmation_bias' // Seeking confirmatory cues while ignoring contradictory anomalies
  | 'availability_heuristic' // Overestimating diagnoses recently seen or emotionally vivid
  | 'base_rate_neglect' // Ignoring prior frequency in favour of salient descriptive traits
  | 'framing_effect' // Divergent conclusions from how the same data is presented

export type CognitiveForcingFunctionType =
  | 'universal_pause' // Mandatory 5-second metacognitive timeout: "What else could this be?"
  | 'differential_divergence' // At least 3 distinct competing causes
  | 'disconfirmation_crucible' // Deliberate search for anomalies that falsify the working hypothesis
  | 'base_rate_recalibration' // Explicit Bayes prior against likelihood ratio
  | 'devils_advocate_inversion' // Arguing why the leading diagnosis is fatal or invalid

export interface DiagnosticHypothesis {
  id: string
  name: string
  systemicMechanism: string
  /** Base rate P(H), 0-1. */
  priorProbability: number
  confirmatoryFeatures: string[]
  contradictoryAnomalies: string[]
  lethalityOrRiskTier: 'catastrophic' | 'critical' | 'moderate' | 'benign'
  /** Builders set false. */
  isTargetOptimalSolution: boolean
}

export interface CognitiveForcingStep {
  id: string
  type: CognitiveForcingFunctionType
  title: string
  instruction: string
  forcingQuestion: string
  targetBiasMitigated: CognitiveBiasType
  /** Builders set 4. */
  minimumExecutionSeconds: number
}

export interface DiagnosticScenario {
  id: string
  domain: 'emergency_medicine' | 'distributed_systems' | 'macro_finance' | 'gpu_architecture'
  title: string
  leadPresenterNarrative: string
  initialSalientData: string[]
  vividHeuristicTrapDescription: string
  defaultSystem1DiagnosisId: string
  subtleAnomalies: string[]
  hypotheses: DiagnosticHypothesis[]
  cognitiveForcingSteps: CognitiveForcingStep[]
  authoritativeResolution: string
  epistemicTakeaway: string
}

export interface DualProcessSessionMetrics {
  scenarioId: string
  system1InitialDiagnosisId: string
  system1DecisionLatencyMs: number
  /** 0-1. */
  system1InitialConfidence: number
  completedForcingStepIds: string[]
  discoveredAnomalies: string[]
  system2FinalDiagnosisId: string
  /** 0-1. */
  system2FinalConfidence: number
  reflectiveOverrideOccurred: boolean
  /** 0-1. */
  cognitiveDecouplingScore: number
  /** 0-1. */
  biasVulnerabilityScore: number
  /** 0-1. */
  reflectiveMindIndex: number
  diagnosticAccuracyAchieved: boolean
}

export function generateFSRSDebiasingDeck(scenario: DiagnosticScenario): FSRSDebiasingCard[] {
  const cards: FSRSDebiasingCard[] = []

  // 1. General Cognitive Forcing Rules for this scenario
  scenario.cognitiveForcingSteps.forEach((step, index) => {
    const bias = CANONICAL_COGNITIVE_BIAS_CATALOG[step.targetBiasMitigated]
    cards.push({
      id: `${scenario.id}_debiasing_cff_${index + 1}`,
      scenarioDomain: scenario.domain,
      biasType: step.targetBiasMitigated,
      forcingType: step.type,
      question: `[${scenario.title}] In diagnostic dilemma "${scenario.title}", what Cognitive Forcing Function (CFF) counteracts ${bias.label}?`,
      answer: `Implement ${step.title}: "${step.instruction}"\n\nForcing Question to demand: "${step.forcingQuestion}"`,
      cognitiveMechanism: `Stanovich Reflective Override: Intercepts autonomous System 1 heuristics (${bias.label}) by decoupling working memory to audit counterfactual hypotheses.`,
      croskerryRule: bias.croskerryAntidote,
      heuristicTrapExample: scenario.vividHeuristicTrapDescription,
    })
  })

  // 2. Falsification & Anomaly Cards
  scenario.subtleAnomalies.forEach((anomaly, index) => {
    cards.push({
      id: `${scenario.id}_anomaly_card_${index + 1}`,
      scenarioDomain: scenario.domain,
      biasType: 'confirmation_bias',
      forcingType: 'disconfirmation_crucible',
      question: `[${scenario.title}] What key anomaly falsifies the default heuristic hypothesis ("${scenario.defaultSystem1DiagnosisId}")?`,
      answer: `Anomaly ${index + 1}: ${anomaly}\n\nAuthoritative Resolution: ${scenario.authoritativeResolution}`,
      cognitiveMechanism:
        'Popperian Falsification: Disconfirming anomalies are given zero weight by default System 1, requiring active deliberate retrieval.',
      croskerryRule:
        'Actively seek the anomaly that invalidates the working diagnosis before writing orders.',
      heuristicTrapExample: scenario.vividHeuristicTrapDescription,
    })
  })

  return cards
}
