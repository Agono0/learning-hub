/**
 * The body the SRL studio sends to `POST /api/srl/sessions` (spec 46.01 MTC-107).
 *
 * The route takes the three phase scores, the learner's own rating and one yes/no, then derives the
 * maturity index, the tier and the goal attainment on the server, so nothing here may send those. A
 * stored row can therefore always be re-derived and cannot be forged from the client.
 *
 * The accurate-attribution flag is the same rule the studio's own goal-attainment gauge uses (a cause
 * the learner controls), so the goal attainment stored with the row equals the number they saw when
 * they saved it. Scores are rounded to two places, the precision the studio displays.
 */
import type { SRLSessionMetrics } from '@learning-hub/core/srl'

export interface SrlStudioSaveInput {
  metrics: SRLSessionMetrics
  /** The learner's rating of the cycle, 0..1. */
  selfEvaluationScore: number
  /** `controllability` of the cause they picked, or null before they pick one. */
  attributionControllability: string | null
  /** A calibrated challenge id, when the cycle used one. */
  challengeId?: string
}

export interface SrlSessionPostBody {
  forethoughtScore: number
  volitionalScore: number
  attributionScore: number
  selfEvaluationScore: number
  accurateAttribution: boolean
  challengeId?: string
}

/** Clamps into the 0..1 scale the route's schema accepts and rounds to two places. */
function unit(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100))
}

/**
 * A cycle can be saved once its last phase has something in it: with no cause picked there is no
 * attribution score and nothing worth keeping.
 */
export function isSrlSessionSavable(metrics: SRLSessionMetrics): boolean {
  return metrics.isReflectionComplete
}

export function buildSrlSessionInput({
  metrics,
  selfEvaluationScore,
  attributionControllability,
  challengeId,
}: SrlStudioSaveInput): SrlSessionPostBody {
  return {
    forethoughtScore: unit(metrics.forethoughtPlanningQuality),
    volitionalScore: unit(metrics.volitionalControlEfficiency),
    attributionScore: unit(metrics.attributionalResilienceScore),
    selfEvaluationScore: unit(selfEvaluationScore),
    accurateAttribution: attributionControllability === 'controllable',
    ...(challengeId ? { challengeId } : {}),
  }
}
