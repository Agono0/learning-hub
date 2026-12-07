/**
 * @file hypercorrection-engine.ts
 * @module @learning-hub/core/metacognition
 * @description Dynamic Self-Regulated Metacognitive Calibration & Hypercorrection Engine.
 *
 * Implements:
 * 1. Thomas O. Nelson & Louis Narens (1990) "Metamemory: A Theoretical Framework and New Findings"
 *    - Dual-level metacognitive control architecture (Object-Level vs Meta-Level).
 *    - Prospective Monitoring: Ease-of-Learning (EOL), Judgment-of-Learning (JOL).
 *    - Immediate / Retrospective Monitoring: Feeling-of-Knowing (FOK), Retrospective Confidence Judgments (RCJ).
 * 2. Edward C. Butterfield & Janet Metcalfe (2001, 2006) "The Hypercorrection Effect"
 *    - Epistemic prediction error / cognitive surprise dynamics: errors made with high confidence
 *      elicit an attention surge, P300 event-related potential mobilization, and are corrected
 *      dramatically faster and retained longer than low-confidence errors.
 * 3. Leo A. Goodman & William H. Kruskal (1954, 1972) Gamma Correlation (γ):
 *    - Nonparametric rank correlation measuring metacognitive resolution / discrimination.
 * 4. Allan H. Murphy (1973) Brier Score Partitioning:
 *    - Brier Score = Reliability (Calibration Error) - Resolution + Uncertainty (Base Rate).
 * 5. Asher Koriat & Robert A. Bjork (2005) "Illusions of Competence in Monitoring One's Knowledge":
 *    - Detection of fluency fallacies, intuitive physics heuristics, and lexical familiarity illusions.
 */


// TD-05: scenario corpora (content, not logic) live in './content'.


import type { CognitiveIllusionType, TrialMetacognitiveRecord } from './hypercorrection-engine.schema'
import { EPISTEMIC_CRUCIBLE_PROBLEMS } from './hypercorrection-engine.schema'
export type { CognitiveIllusionType, CrucibleOption, EpistemicCrucibleItem, TrialMetacognitiveRecord } from './hypercorrection-engine.schema'

// ---------------------------------------------------------------------------
// 1. Types & Zod Schemas
// ---------------------------------------------------------------------------









export interface CalibrationBin {
  binMin: number
  binMax: number
  label: string
  trialCount: number
  meanConfidence: number
  meanAccuracy: number
  calibrationError: number // (meanConfidence - meanAccuracy)^2
}

export interface MurphyBrierDecomposition {
  overallBrier: number
  reliability: number // Calibration error: lower is better (0 = perfect calibration)
  resolution: number // Ability to discriminate correct vs incorrect: higher is better
  uncertainty: number // Base rate variance: p*(1-p)
}

export interface MetacognitiveCalibrationProfile {
  sampleSize: number
  overallAccuracy: number
  meanConfidence: number
  brierScore: number
  murphyDecomposition: MurphyBrierDecomposition
  goodmanKruskalGamma: number // Metacognitive resolution (-1.0 to +1.0)
  absoluteOverconfidenceBias: number // meanConfidence - overallAccuracy
  calibrationBins: CalibrationBin[]
  hypercorrectionOpportunityRate: number // HCE count / total errors
  hypercorrectionCount: number
  metacognitiveCalibrationIndex: number // 0 to 100 composite calibration quality
  status:
    | 'no_evidence'
    | 'expertly_calibrated'
    | 'severe_fluency_illusion'
    | 'mild_overconfidence'
    | 'underconfident_impostor'
    | 'uncalibrated_guessing'
  dominantCognitiveIllusion: CognitiveIllusionType | null
  recommendations: string[]
}

// ---------------------------------------------------------------------------
// 2. Goodman-Kruskal Gamma (γ) Nonparametric Rank Correlation
// ---------------------------------------------------------------------------

/**
 * Calculates Goodman & Kruskal's Gamma (γ) for metacognitive resolution:
 * Measures whether items given higher confidence ratings are genuinely more likely
 * to be correct than items given lower confidence ratings.
 *
 * γ = (C - D) / (C + D)
 * where C is concordant pairs, D is discordant pairs.
 * If C + D == 0, returns 0.
 */

export const METACOGNITION_MIN_TRIALS = 4

/** The empty and below-minimum profile: honest zeros, no score, no tier (MTC-203). */
export const MIN_CALIBRATION_TRIALS = METACOGNITION_MIN_TRIALS

/** True when a sample is large enough to show a calibration score. */
export function hasCalibrationEvidence(sampleSize: number): boolean {
  return sampleSize >= MIN_CALIBRATION_TRIALS
}


export interface HypercorrectionSessionState {
  currentProblemIndex: number
  problemIds: string[]
  activeItemId: string
  prospectiveJOL: number | null
  selectedOptionId: string | null
  retrospectiveConfidence: number | null
  phase: 'prospective_jol' | 'option_selection' | 'confidence_rating' | 'feedback_deconstruction'
  trials: TrialMetacognitiveRecord[]
  profile: MetacognitiveCalibrationProfile
  hypercorrectedCardIds: string[]
}


export interface FSRSHypercorrectionCard {
  id: string
  front: string
  back: string
  tags: string[]
  suggestedInitialStability: number // Boosted stability for hypercorrected items (Butterfield 2001)
  suggestedInitialDifficulty: number
  metadata: {
    itemId: string
    cognitiveIllusionType?: CognitiveIllusionType
    epistemicSurpriseScore: number
    isHypercorrected: boolean
  }
}

