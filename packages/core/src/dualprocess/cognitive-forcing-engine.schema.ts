/**
 * Schemas and validators for `cognitive-forcing-engine` — split out so importing the
 * logic does not pull zod into every route that reaches it.
 */
import { z } from 'zod'
import { CANONICAL_COGNITIVE_BIAS_CATALOG } from './content'
import type { FSRSDebiasingCard } from './cognitive-forcing-engine'

export const MindSystemSchema = z.enum([
  'autonomous_mind', // System 1: heuristic, associative, effortless, rapid
  'algorithmic_mind', // System 2: cognitive decoupling, hypothetical simulation, rule application
  'reflective_mind', // System 2: epistemic vigilance, cognitive override, rationality dispositions
])

export type MindSystem = z.infer<typeof MindSystemSchema>

export const CognitiveBiasTypeSchema = z.enum([
  'premature_closure', // Ceasing diagnostic enquiry once a plausible answer is reached
  'anchoring_adjustment', // Disproportionate reliance on initial presentation data
  'search_satisficing', // Settling on the first acceptable solution found, ignoring superior ones
  'confirmation_bias', // Actively seeking confirmatory cues while ignoring contradictory anomalies
  'availability_heuristic', // Overestimating probability of diagnoses recently seen or emotionally vivid
  'base_rate_neglect', // Ignoring prior statistical frequency in favor of salient descriptive traits
  'framing_effect', // Reaching divergent conclusions based on how data is semantically presented
])

export type CognitiveBiasType = z.infer<typeof CognitiveBiasTypeSchema>

export const CognitiveForcingFunctionTypeSchema = z.enum([
  'universal_pause', // Mandatory 5-second metacognitive timeout: "What else could this be?"
  'differential_divergence', // Generation of at least 3 distinct competing pathophysiological/systemic causes
  'disconfirmation_crucible', // Deliberate search for anomalies that falsify the preferred working hypothesis
  'base_rate_recalibration', // Explicit calculation of Bayes prior vs likelihood ratio
  'devils_advocate_inversion', // Arguing why the leading diagnosis is completely fatal or invalid
])

export type CognitiveForcingFunctionType = z.infer<typeof CognitiveForcingFunctionTypeSchema>

export const DiagnosticHypothesisSchema = z.object({
  id: z.string(),
  name: z.string(),
  systemicMechanism: z.string(),
  priorProbability: z.number().min(0).max(1), // Base rate P(H)
  confirmatoryFeatures: z.array(z.string()),
  contradictoryAnomalies: z.array(z.string()),
  lethalityOrRiskTier: z.enum(['catastrophic', 'critical', 'moderate', 'benign']),
  isTargetOptimalSolution: z.boolean().default(false),
})

export type DiagnosticHypothesis = z.infer<typeof DiagnosticHypothesisSchema>

export const CognitiveForcingStepSchema = z.object({
  id: z.string(),
  type: CognitiveForcingFunctionTypeSchema,
  title: z.string(),
  instruction: z.string(),
  forcingQuestion: z.string(),
  targetBiasMitigated: CognitiveBiasTypeSchema,
  minimumExecutionSeconds: z.number().default(4),
})

export type CognitiveForcingStep = z.infer<typeof CognitiveForcingStepSchema>

export const DiagnosticScenarioSchema = z.object({
  id: z.string(),
  domain: z.enum([
    'emergency_medicine',
    'distributed_systems',
    'macro_finance',
    'gpu_architecture',
  ]),
  title: z.string(),
  leadPresenterNarrative: z.string(),
  initialSalientData: z.array(z.string()),
  vividHeuristicTrapDescription: z.string(),
  defaultSystem1DiagnosisId: z.string(),
  subtleAnomalies: z.array(z.string()),
  hypotheses: z.array(DiagnosticHypothesisSchema),
  cognitiveForcingSteps: z.array(CognitiveForcingStepSchema),
  authoritativeResolution: z.string(),
  epistemicTakeaway: z.string(),
})

export type DiagnosticScenario = z.infer<typeof DiagnosticScenarioSchema>

export const DualProcessSessionMetricsSchema = z.object({
  scenarioId: z.string(),
  system1InitialDiagnosisId: z.string(),
  system1DecisionLatencyMs: z.number(),
  system1InitialConfidence: z.number().min(0).max(1),
  completedForcingStepIds: z.array(z.string()),
  discoveredAnomalies: z.array(z.string()),
  system2FinalDiagnosisId: z.string(),
  system2FinalConfidence: z.number().min(0).max(1),
  reflectiveOverrideOccurred: z.boolean(),
  cognitiveDecouplingScore: z.number().min(0).max(1),
  biasVulnerabilityScore: z.number().min(0).max(1),
  reflectiveMindIndex: z.number().min(0).max(1),
  diagnosticAccuracyAchieved: z.boolean(),
})

export type DualProcessSessionMetrics = z.infer<typeof DualProcessSessionMetricsSchema>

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
