/**
 * Wiring helpers for the SRL studio (spec 46.01 MTC-107). The studio computed its metrics in the
 * browser and lost them on reload; the route in this stack (`/api/srl/sessions`) stores the plan when
 * a cycle opens and the three phase scores when it closes.
 *
 * These are the pure parts, kept out of the component so they can be tested without a DOM: what to
 * send, and which stored session to resume. The scores are 0..1, the scale `calculateSRLMaturityIndex`
 * clamps to and the route's schema accepts; a value outside it is refused, not rounded silently.
 */
import type { SRLSessionMetrics } from '@learning-hub/core/srl'

export const SCORE_MIN = 0
export const SCORE_MAX = 1

/** A stored session as the route returns it. */
export interface SrlSessionView {
  id: string
  challengeId: string
  status: string
  metrics?: { cyclicalMaturityIndex?: number } | null
}

export interface SrlStartInput {
  challengeId: string
  goalOrientation: string
  goalStatement: string
  checkpointIds: readonly string[]
}

export interface SrlStartBody {
  action: 'start'
  challengeId: string
  goalOrientation: string
  goalStatement?: string
  checkpointIds: string[]
}

export interface SrlCompleteBody {
  action: 'complete'
  sessionId: string
  forethoughtScore: number
  volitionalScore: number
  attributionScore: number
}

/** Keep a score inside the 0..1 scale the engine and the route both use. */
export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return SCORE_MIN
  return Math.min(SCORE_MAX, Math.max(SCORE_MIN, value))
}

/**
 * The body that opens a cycle. The plan is stored as the learner set it; an empty goal statement is
 * left out so the route fills in the challenge default rather than storing a blank.
 */
export function startBody(input: SrlStartInput): SrlStartBody {
  const goal = input.goalStatement.trim()
  return {
    action: 'start',
    challengeId: input.challengeId,
    goalOrientation: input.goalOrientation,
    ...(goal ? { goalStatement: goal } : {}),
    checkpointIds: [...input.checkpointIds],
  }
}

/** The body that closes it, with the three phase scores the studio already shows. */
export function completeBody(sessionId: string, metrics: SRLSessionMetrics): SrlCompleteBody {
  return {
    action: 'complete',
    sessionId,
    forethoughtScore: clampScore(metrics.forethoughtPlanningQuality),
    volitionalScore: clampScore(metrics.volitionalControlEfficiency),
    attributionScore: clampScore(metrics.attributionalResilienceScore),
  }
}

/**
 * The open cycle to resume for this challenge: the newest `open` row for it, or null when there is
 * none. Completed rows are history, and a cycle of another challenge is not this one.
 */
export function resumableSession(
  sessions: readonly SrlSessionView[],
  challengeId: string,
): SrlSessionView | null {
  for (const session of sessions) {
    if (session.status === 'open' && session.challengeId === challengeId) return session
  }
  return null
}
