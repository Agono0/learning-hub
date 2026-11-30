/**
 * View helpers for the region screen (PRM-352).
 *
 * The rules are in `@learning-hub/core/auth` and the API answers with a check. This file names the
 * reason, picks the tone for a state, and writes the one line that explains why the person is being
 * asked, so the component holds no wording of its own.
 */
import type { ChallengeState, RegionChallenge, RegionVerdict } from '@learning-hub/core/auth/index'

export type RegionTone = 'pending' | 'confirmed' | 'failed' | 'expired'

export function stateTone(state: ChallengeState): RegionTone {
  return state
}

/** Why the person is being asked, in one key. */
export function reasonKey(reason: string): string {
  return `region.reason.${reason}`
}

export function stateLabelKey(state: ChallengeState): string {
  return `region.state.${state}`
}

/** The line that says what changed, naming both places when the old one is known. */
export function challengeLine(challenge: RegionChallenge): {
  key: string
  params: Record<string, string>
} {
  if (challenge.fromRegion) {
    return {
      key: 'region.line.from',
      params: { from: challenge.fromRegion, to: challenge.toRegion },
    }
  }
  return { key: 'region.line.first', params: { to: challenge.toRegion } }
}

/** How far and how fast, when the numbers are there: "3,497 km in 1 minute". */
export function jumpLine(
  verdict: RegionVerdict | null,
): { key: string; params: Record<string, string | number> } | null {
  if (!verdict || verdict.km === null || verdict.minutes === null) return null
  return { key: 'region.jump', params: { km: verdict.km, minutes: verdict.minutes } }
}

/** A pending check is the only one that can be answered. */
export function canAnswer(challenge: RegionChallenge | null): boolean {
  return challenge?.state === 'pending'
}

/** The line the screen shows after an answer. */
export function answerResultKey(sessionEnds: boolean): string {
  return sessionEnds ? 'region.answer.ended' : 'region.answer.kept'
}
