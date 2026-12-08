/**
 * Learning HUB — Multi-Representational Fluency & Representational Competence Engine
 *
 * Grounded in the cognitive science of:
 * - Shaaron Ainsworth (1999, 2006):
 *   "A functional taxonomy of multiple representations" (Computers & Education)
 *   "DeFT (Design, Functions, Tasks) framework for learning with multiple representations"
 *   (Learning and Instruction)
 *   Complementary, Constraining, and Constructing cognitive functions of Multiple External Representations (MERs).
 * - Richard Lesh, Thomas Post, & Merlyn Behr (1987):
 *   "Representations and Translations among Representations in Mathematics Learning and Problem Solving"
 *   The Lesh Translation Model: fluency across symbolic, manipulative, pictorial, verbal, and contextual modes.
 * - Robert L. Goldstone & Ji Y. Son (2005):
 *   "The Transfer of Scientific Principles Using Concrete and Idealized Simulations" (Cognitive Science)
 *   Concreteness fading: scaffolding understanding from grounded perceptual cases to abstract formalisms.
 * - Richard E. Mayer (2005):
 *   "Cognitive Theory of Multimedia Learning" (CTML)
 *   Multiple representation principle and spatial/temporal contiguity in cross-modal integration.
 */

import type {
  AinsworthDeFTFunction,
  RepresentationModality,
} from './representational-fluency-engine.schema'
export type {
  AinsworthDeFTFunction,
  CrossModalMappingChallenge,
  ModalityArtifact,
  RepresentationModality,
  RepresentationalProblem,
  RepresentationalSessionMetrics,
} from './representational-fluency-engine.schema'

// -----------------------------------------------------------------------------
// Schemas & Types
// -----------------------------------------------------------------------------

export interface FSRSTranslationCard {
  id: string
  problemTitle: string
  sourceModality: RepresentationModality
  targetModality: RepresentationModality
  deftFunction: AinsworthDeFTFunction
  prompt: string
  answer: string
  isomorphismRule: string
  cognitiveAffordanceNote: string
}

// -----------------------------------------------------------------------------
// Modality Metadata & Lesh Model Catalog
// -----------------------------------------------------------------------------

export interface ModalityCatalogEntry {
  modality: RepresentationModality
  label: string
  leshEquivalent: string
  primaryStrength: string
  vulnerabilityToMisconception: string
}

export function calculateRepresentationalCoordinationGap(params: {
  totalChallenges: number
  correctChallenges: number
  exploredModalitiesCount: number
}): number {
  if (params.totalChallenges === 0) return 1.0

  const accuracy = params.correctChallenges / params.totalChallenges
  const explorationFraction = Math.min(1.0, params.exploredModalitiesCount / 5.0)

  // Gap is high when accuracy is low or representations are unvisited
  const gap = 1.0 - (0.6 * accuracy + 0.4 * explorationFraction)
  return Number(Math.max(0, Math.min(1, gap)).toFixed(3))
}

/**
 * Calculates Cross-Modal Coherence Score.
 * Reflects how consistently the learner can translate across different modality pairings.
 */
export function calculateCrossModalCoherenceScore(params: {
  totalChallenges: number
  correctChallenges: number
  averageTranslationLatencyMs: number
}): number {
  if (params.totalChallenges === 0) return 0

  const accuracy = params.correctChallenges / params.totalChallenges

  // Latency penalty: translations taking > 15s show high cognitive friction
  const latencyFactor = Math.max(
    0,
    Math.min(1.0, 1.0 - (params.averageTranslationLatencyMs - 3000) / 15000),
  )

  const coherence = 0.7 * accuracy + 0.3 * latencyFactor
  return Number(Math.max(0, Math.min(1, coherence)).toFixed(3))
}

/**
 * Calculates the overall Multi-Representational Fluency Index.
 *
 * Fluency_index = w1 * Accuracy + w2 * ModalityDiversity + w3 * Coherence + w4 * (1 - Gap)
 */
export function calculateRepresentationalFluencyIndex(params: {
  totalChallenges: number
  correctChallenges: number
  exploredModalitiesCount: number
  crossModalCoherenceScore: number
  representationalCoordinationGap: number
}): number {
  const accuracy =
    params.totalChallenges > 0 ? params.correctChallenges / params.totalChallenges : 0
  const diversity = Math.min(1.0, params.exploredModalitiesCount / 5.0)
  const coherence = params.crossModalCoherenceScore
  const gapResistance = 1.0 - params.representationalCoordinationGap

  const fluency = 0.35 * accuracy + 0.25 * diversity + 0.25 * coherence + 0.15 * gapResistance

  return Number(Math.max(0, Math.min(1, fluency)).toFixed(3))
}

export type RepresentationalFluencyTier =
  | 'unimodal_novice' // Locked in single modality; high translation friction
  | 'bimodal_translator' // Translates between 2 familiar representations
  | 'multimodal_integrator' // Coordinates 3-4 representations effectively
  | 'polymath_fluent' // Seamless Ainsworth DeFT integration across all 5 modalities

export function evaluateRepresentationalFluencyTier(
  fluencyIndex: number,
): RepresentationalFluencyTier {
  if (fluencyIndex >= 0.85) return 'polymath_fluent'
  if (fluencyIndex >= 0.7) return 'multimodal_integrator'
  if (fluencyIndex >= 0.45) return 'bimodal_translator'
  return 'unimodal_novice'
}

// -----------------------------------------------------------------------------
// FSRS-6 Cross-Modal Translation Flashcard Generator
// -----------------------------------------------------------------------------

/**
 * Generates spaced repetition cards focused on cross-modal translation isomorphisms.
 */
