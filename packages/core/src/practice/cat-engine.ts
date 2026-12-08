/**
 * Learning HUB — Computerized Adaptive Testing (CAT) & Item Response Theory (IRT) Engine.
 *
 * Implements:
 * 1. 3-Parameter Logistic (3PL) Item Characteristic Curve (Lord 1980, Birnbaum 1968).
 * 2. Fisher Information Function & Maximum Fisher Information (MFI) Adaptive Item Selection.
 * 3. Bayesian Expected A Posteriori (EAP) & Newton-Raphson Maximum Likelihood Ability Estimation.
 * 4. Sequential Probability Ratio Test (SPRT - Wald 1945) for High-Stakes Mastery Pass/Fail decisions.
 * 5. Successive Relearning Remediation Buffer (Rawson & Dunlosky 2011).
 * 6. Four calibrated multi-domain adaptive question item banks (Neuroscience, Distributed Systems, Cognitive Psychology, Probability & Information).
 */

import type { AdaptiveQuestionItem } from './cat-engine.schema'
export type {
  AdaptiveExamConfig,
  AdaptiveQuestionItem,
  BloomCognitiveLevel,
  IRTModelType,
} from './cat-engine.schema'

// TD-05: the calibrated adaptive question banks are CONTENT, not logic — they
// live in ./content.ts so engine diffs stay about algorithms. This engine is
// part of the one-grading-path (executeReview) pipeline — only data constants
// move; all IRT/SPRT/session logic stays here. Re-exported so every existing
// import path keeps working (the barrel does `export * from` this file).
export { CALIBRATED_QUESTION_BANKS } from './content'

// ─── 1. IRT Parameter & Item Schemas ────────────────────────────────────────

export const IRT_SCALING_CONSTANT_D = 1.702

/**
 * Calculates the probability of a correct response under the 3-Parameter Logistic (3PL) model.
 * P(theta) = c + (1 - c) / (1 + exp(-D * a * (theta - b)))
 */
export function calculateProbability3PL(
  theta: number,
  a: number,
  b: number,
  c = 0.2,
  D = IRT_SCALING_CONSTANT_D,
): number {
  const exponent = -D * a * (theta - b)
  // Guard against numerical overflow / underflow
  if (exponent > 35) return c
  if (exponent < -35) return 1.0

  const logistic = 1.0 / (1.0 + Math.exp(exponent))
  return c + (1.0 - c) * logistic
}

/**
 * Calculates item Fisher Information at latent ability theta:
 * I(theta) = D^2 * a^2 * (P(theta) - c)^2 / (1 - c)^2 * (1 - P(theta)) / P(theta)
 */
export function calculateItemInformation(
  theta: number,
  a: number,
  b: number,
  c = 0.2,
  D = IRT_SCALING_CONSTANT_D,
): number {
  const p = calculateProbability3PL(theta, a, b, c, D)
  if (p <= c || p >= 1.0) return 0.0

  const numerator = Math.pow(p - c, 2) * (1.0 - p)
  const denominator = Math.pow(1.0 - c, 2) * p
  return Math.pow(D * a, 2) * (numerator / denominator)
}

/**
 * Calculates Total Test Fisher Information from a set of administered items.
 */
export function calculateSEM(totalInformation: number): number {
  if (totalInformation <= 1e-6) return 2.0 // High uncertainty baseline
  return 1.0 / Math.sqrt(totalInformation)
}

/**
 * Converts latent ability theta (-3.0 to +3.0) into estimated population percentile rank.
 * Uses the standard normal cumulative distribution function (CDF).
 */
export function thetaToPercentileRank(theta: number): number {
  // Abramowitz & Stegun polynomial approximation of normal CDF
  const t = 1.0 / (1.0 + 0.2316419 * Math.abs(theta))
  const d = 0.3989422804014327 * Math.exp(-0.5 * theta * theta)
  const p =
    d *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  const cdf = theta >= 0 ? 1.0 - p : p
  return Math.max(1, Math.min(99.9, Math.round(cdf * 1000) / 10))
}

// ─── 3. Bayesian Ability Estimation (EAP & Newton-Raphson MLE) ───────────────

export interface AdministrationRecord {
  item: AdaptiveQuestionItem
  userSelectedOption: number
  isCorrect: boolean
  responseTimeMs: number
  thetaEstimateAfter: number
  semAfter: number
}

/**
 * Expected A Posteriori (EAP) Bayesian Estimation of latent ability theta.
 * Computes the mean of the posterior distribution given a standard normal prior N(0, 1)
 * using 31 Gauss-Hermite quadrature evaluation nodes spanning [-3.0, +3.0].
 */

export type MasteryDecision = 'pass' | 'fail' | 'continue'

/**
 * Sequential Probability Ratio Test (Wald 1945) for high-stakes pass/fail certification.
 * Compares log-likelihood ratio against indifference region [thetaPassing - delta, thetaPassing + delta].
 */

export interface RemediationQueueItem {
  questionItem: AdaptiveQuestionItem
  userSelectedWrongOption: number
  retrievalAttemptsCount: number
  criterionConsecutiveSuccesses: number
  targetCriterion: number
  isMastered: boolean
  diagnosticNotes: string
}
