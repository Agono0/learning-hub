/**
 * SRL session records (spec 46.01 MTC-107).
 *
 * The SRL studio computes a maturity index on the client and then forgets it. This module is the pure
 * half of keeping it: the input a route accepts, the numbers the SERVER derives from it, and the trend
 * over saved sessions. A client sends the three phase scores and one yes/no, never the index, the tier or
 * the goal attainment value, so a stored row can always be re-derived and cannot be forged.
 *
 * Scale: every score here is 0..1, the engine's own scale. `srlEvaluateInputSchema` is 0..10, so
 * `srlEvaluateToUnitScores` is the one documented conversion between the two.
 */
import { z } from 'zod'
import {
  calculateGoalAttainmentScale,
  calculateSRLMaturityIndex,
  evaluateSRLMaturityTier,
  type SRLSessionMetrics,
  type SrlEvaluateInput,
} from './self-regulated-learning-engine'

const unit = z.number().finite().min(0).max(1)

/** What a client may send for one finished SRL cycle. */
export const srlSessionInputSchema = z.object({
  forethoughtScore: unit,
  volitionalScore: unit,
  attributionScore: unit,
  /** The learner's own rating of how the cycle went, 0..1. */
  selfEvaluationScore: unit,
  /** Whether the causal attribution chosen was the adaptive one for the scenario. */
  accurateAttribution: z.boolean(),
  /** A calibrated challenge id from `CALIBRATED_SRL_CHALLENGES`, when the cycle used one. */
  challengeId: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9_.:-]+$/)
    .optional(),
})
export type SrlSessionInput = z.infer<typeof srlSessionInputSchema>

/** The values the server derives and stores next to the inputs. */
export interface SrlSessionDerived {
  maturityIndex: number
  tier: SRLSessionMetrics['currentMaturityTier']
  goalAttainment: number
}

export function deriveSrlSession(input: SrlSessionInput): SrlSessionDerived {
  const maturityIndex = calculateSRLMaturityIndex(
    input.forethoughtScore,
    input.volitionalScore,
    input.attributionScore,
  )
  return {
    maturityIndex,
    tier: evaluateSRLMaturityTier(maturityIndex),
    goalAttainment: calculateGoalAttainmentScale(
      input.volitionalScore,
      input.accurateAttribution,
      input.selfEvaluationScore,
    ),
  }
}

/**
 * Converts the 0..10 scores of `srlEvaluateInputSchema` to the engine's 0..1 scale. Reflection maps to
 * attribution and performance to volitional control, the two phases those words name in the engine.
 * Rounds to 4 places so a stored row compares equal after a round trip.
 */
export function srlEvaluateToUnitScores(
  input: SrlEvaluateInput,
): Pick<SrlSessionInput, 'forethoughtScore' | 'volitionalScore' | 'attributionScore'> {
  const to = (n: number) => Math.round((Math.min(10, Math.max(0, n)) / 10) * 10_000) / 10_000
  return {
    forethoughtScore: to(input.forethoughtScore),
    volitionalScore: to(input.performanceScore),
    attributionScore: to(input.reflectionScore),
  }
}

export type SrlTrendDirection = 'insufficient_data' | 'improving' | 'declining' | 'steady'

export interface SrlTrend {
  sessionCount: number
  first: number | null
  latest: number | null
  /** latest minus first, rounded to 2 places; null with fewer than two sessions. */
  change: number | null
  direction: SrlTrendDirection
}

/** A change smaller than this is called steady: the index itself is rounded to 2 places. */
export const SRL_TREND_EPSILON = 0.05

/** Trend of the maturity index over sessions given oldest first. One session is not a trend. */
export function srlTrend(indexesOldestFirst: readonly number[]): SrlTrend {
  const n = indexesOldestFirst.length
  if (n === 0) {
    return {
      sessionCount: 0,
      first: null,
      latest: null,
      change: null,
      direction: 'insufficient_data',
    }
  }
  const first = indexesOldestFirst[0]!
  const latest = indexesOldestFirst[n - 1]!
  if (n < 2) {
    return { sessionCount: n, first, latest, change: null, direction: 'insufficient_data' }
  }
  const change = Math.round((latest - first) * 100) / 100
  const direction: SrlTrendDirection =
    change >= SRL_TREND_EPSILON
      ? 'improving'
      : change <= -SRL_TREND_EPSILON
        ? 'declining'
        : 'steady'
  return { sessionCount: n, first, latest, change, direction }
}
