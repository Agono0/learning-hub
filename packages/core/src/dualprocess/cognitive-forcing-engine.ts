/**
 * Learning HUB — Dual-Process Diagnostic & Cognitive Forcing Engine
 *
 * Grounded in the foundational research of:
 * - Daniel Kahneman (2011): "Thinking, Fast and Slow"
 *   Dual-system cognitive architecture: System 1 (fast, autonomous, associative, low-effort)
 *   versus System 2 (slow, deliberative, rule-governed, high-effort).
 * - Keith E. Stanovich & Richard F. West (2000); Keith E. Stanovich (2009, 2011):
 *   "Rationality and the Reflective Mind" (Oxford University Press)
 *   Tripartite model of mind: Autonomous Mind (System 1 heuristics),
 *   Algorithmic Mind (System 2 fluid intelligence, working memory, cognitive decoupling),
 *   and Reflective Mind (System 2 epistemic regulation, rational thinking dispositions, heuristic override).
 * - Pat Croskerry (2002, 2003):
 *   "Achieving Quality in Clinical Decision Making: Cognitive Strategies and Detection of Bias"
 *   "Cognitive Forcing Functions in Clinical Decision Making"
 *   Universal, generic, and specific Cognitive Forcing Functions (CFFs) to prevent premature closure,
 *   anchoring, search satisficing, confirmation bias, and framing effects.
 * - Jonathan St. B. T. Evans (2008):
 *   "Dual-Processing Accounts of Reasoning, Judgment, and Social Cognition"
 *   Default-interventionist paradigm: System 1 generates default responses;
 *   System 2 intervenes only when reflective monitoring detects cognitive conflict.
 */

import { CANONICAL_COGNITIVE_BIAS_CATALOG } from './content'

import type {
  CognitiveBiasType,
  CognitiveForcingFunctionType,
} from './cognitive-forcing-engine.schema'
export type {
  CognitiveBiasType,
  CognitiveForcingFunctionType,
  CognitiveForcingStep,
  DiagnosticHypothesis,
  DiagnosticScenario,
  DualProcessSessionMetrics,
  MindSystem,
} from './cognitive-forcing-engine.schema'

// TD-05: scenario corpora (bias catalog, calibrated diagnostic scenarios) are
// CONTENT, not logic — they live in ./content.ts so engine diffs stay about
// algorithms. Re-exported so every existing import path keeps working (the barrel
// does `export * from` this file).
export { CANONICAL_COGNITIVE_BIAS_CATALOG, CALIBRATED_DIAGNOSTIC_SCENARIOS } from './content'

// -----------------------------------------------------------------------------
// Schemas & Types
// -----------------------------------------------------------------------------

export interface FSRSDebiasingCard {
  id: string
  scenarioDomain: string
  biasType: CognitiveBiasType
  forcingType: CognitiveForcingFunctionType
  question: string
  answer: string
  cognitiveMechanism: string
  croskerryRule: string
  heuristicTrapExample: string
}

// -----------------------------------------------------------------------------
// Bias Taxonomy Catalog & Cognitive Forcing Function Rules
// -----------------------------------------------------------------------------

export interface BiasCatalogEntry {
  type: CognitiveBiasType
  label: string
  definition: string
  classicManifestation: string
  croskerryAntidote: string
  primaryCFF: CognitiveForcingFunctionType
}

// Catalog moved verbatim to ./content.ts (TD-05 — content, not logic); re-exported
// at the top of this file so import paths are unchanged.

// -----------------------------------------------------------------------------
// Calibrated Diagnostic Scenarios (Medicine, Systems, Finance, GPU)
// -----------------------------------------------------------------------------

// Scenario corpus moved verbatim to ./content.ts (TD-05 — content, not logic);
// re-exported at the top of this file so import paths are unchanged.

// -----------------------------------------------------------------------------
// Computational Heuristics & Scoring Functions
// -----------------------------------------------------------------------------

/**
 * Calculates Stanovich's Cognitive Decoupling score.
 * Cognitive decoupling is the algorithmic mind's ability to maintain a secondary
 * counterfactual mental model detached from default primary representations.
 */
export function calculateCognitiveDecouplingScore(params: {
  hypothesesConsideredCount: number
  anomaliesDiscoveredCount: number
  forcingStepsCompletedCount: number
  totalForcingStepsCount: number
}): number {
  const hypFactor = Math.min(1.0, params.hypothesesConsideredCount / 3.0)
  const anomFactor = Math.min(1.0, params.anomaliesDiscoveredCount / 3.0)
  const forcingFactor =
    params.totalForcingStepsCount > 0
      ? params.forcingStepsCompletedCount / params.totalForcingStepsCount
      : 0

  const decoupling = 0.35 * hypFactor + 0.35 * anomFactor + 0.3 * forcingFactor
  return Number(Math.max(0, Math.min(1, decoupling)).toFixed(3))
}

/**
 * Calculates Croskerry's Cognitive Bias Vulnerability score.
 * Decreases as the user executes Cognitive Forcing Functions (CFFs) and confronts anomalies.
 */
export function calculateBiasVulnerabilityScore(params: {
  initialDecisionLatencyMs: number
  forcingStepsCompletedCount: number
  totalForcingStepsCount: number
  anomaliesDiscoveredCount: number
  totalAnomaliesCount: number
}): number {
  // Fast snap judgements (< 3 seconds) dramatically inflate bias vulnerability
  const snapPenalty = params.initialDecisionLatencyMs < 3000 ? 0.35 : 0.05

  const forcingCoverage =
    params.totalForcingStepsCount > 0
      ? params.forcingStepsCompletedCount / params.totalForcingStepsCount
      : 0
  const anomalyCoverage =
    params.totalAnomaliesCount > 0
      ? params.anomaliesDiscoveredCount / params.totalAnomaliesCount
      : 0

  // Bias vulnerability starts high and is dismantled by CFF completion
  const rawVulnerability = 1.0 + snapPenalty - (0.55 * forcingCoverage + 0.4 * anomalyCoverage)
  return Number(Math.max(0.05, Math.min(1.0, rawVulnerability)).toFixed(3))
}

/**
 * Calculates the Stanovich Reflective Mind Index.
 *
 * R_index = w1 * Decoupling + w2 * (1 - Vulnerability) + w3 * ReflectiveOverrideBonus + w4 * Calibration
 */
export function calculateReflectiveMindIndex(params: {
  cognitiveDecouplingScore: number
  biasVulnerabilityScore: number
  reflectiveOverrideOccurred: boolean
  diagnosticAccuracyAchieved: boolean
}): number {
  const decoupling = params.cognitiveDecouplingScore
  const biasResistance = 1.0 - params.biasVulnerabilityScore
  const overrideBonus = params.reflectiveOverrideOccurred ? 1.0 : 0.2
  const accuracyScore = params.diagnosticAccuracyAchieved ? 1.0 : 0.3

  const reflectiveIndex =
    0.3 * decoupling + 0.3 * biasResistance + 0.2 * overrideBonus + 0.2 * accuracyScore

  return Number(Math.max(0, Math.min(1, reflectiveIndex)).toFixed(3))
}

export type ReflectiveMindTier =
  | 'heuristic_impulsive' // System 1 dominated, vulnerable to closure & anchors
  | 'algorithmic_novice' // System 2 active, but lacks structured forcing functions
  | 'reflective_calibrator' // System 2 actively decoupling and auditing biases
  | 'master_diagnostician' // Exceptional Stanovich reflective mind & Croskerry forcing execution

export function evaluateReflectiveMindTier(reflectiveIndex: number): ReflectiveMindTier {
  if (reflectiveIndex >= 0.85) return 'master_diagnostician'
  if (reflectiveIndex >= 0.65) return 'reflective_calibrator'
  if (reflectiveIndex >= 0.4) return 'algorithmic_novice'
  return 'heuristic_impulsive'
}

// -----------------------------------------------------------------------------
// FSRS-6 Debiasing Card Generator
// -----------------------------------------------------------------------------

/**
 * Generates high-yield FSRS-6 debiasing cards bridging Croskerry's Cognitive Forcing
 * Functions to spaced repetition retention.
 */
