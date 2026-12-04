/**
 * The bodies the SRL studio sends to `POST /api/srl/sessions` (spec 46.01 MTC-107).
 *
 * The route opens a session (`start`) with the plan the learner made, then closes it (`complete`)
 * with the three phase scores and derives the maturity index and the tier on the server, so nothing
 * here may send those. A stored row can therefore always be re-derived and cannot be forged from the
 * client. Scores are rounded to two places, the precision the studio displays.
 */
import type { GoalOrientation, SRLSessionMetrics } from '@learning-hub/core/srl'

export interface SrlStudioCycleState {
  metrics: SRLSessionMetrics
  /** The calibrated challenge the cycle ran on. */
  challengeId: string
  goalOrientation: GoalOrientation
  goalStatement: string
  /** The volitional checkpoints finished during the performance phase. */
  checkpointIds: string[]
  /** The causal attribution picked in the reflection phase, or null before they pick one. */
  attributionId: string | null
  /** The learner's rating of the cycle, 0..1. */
  selfEvaluationScore: number
  /** The plan for the next cycle. */
  adaptivePlan: string
}

export interface SrlSessionStartBody {
  action: 'start'
  challengeId: string
  goalOrientation: GoalOrientation
  goalStatement: string
  checkpointIds: string[]
  attributionId: string | null
  selfEvaluation: number
  adaptivePlan: string
}

export interface SrlSessionCompleteBody {
  action: 'complete'
  sessionId: string
  forethoughtScore: number
  volitionalScore: number
  attributionScore: number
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

/** The opening body: the plan exactly as the learner wrote it. */
export function buildSrlSessionStart(state: SrlStudioCycleState): SrlSessionStartBody {
  return {
    action: 'start',
    challengeId: state.challengeId,
    goalOrientation: state.goalOrientation,
    goalStatement: state.goalStatement,
    checkpointIds: state.checkpointIds,
    attributionId: state.attributionId,
    selfEvaluation: unit(state.selfEvaluationScore),
    adaptivePlan: state.adaptivePlan,
  }
}

/** The closing body: the three phase scores, and nothing derived. */
export function buildSrlSessionComplete(
  sessionId: string,
  metrics: SRLSessionMetrics,
): SrlSessionCompleteBody {
  return {
    action: 'complete',
    sessionId,
    forethoughtScore: unit(metrics.forethoughtPlanningQuality),
    volitionalScore: unit(metrics.volitionalControlEfficiency),
    attributionScore: unit(metrics.attributionalResilienceScore),
  }
}
