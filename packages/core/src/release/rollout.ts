/**
 * Staged rollout and halting (spec 22/07 REL-804, 22/03 REL-407).
 *
 * A release goes to a share of installs, decided locally from an install id
 * and the flag key, so no server has to keep a list of who is in. The bucket
 * is stable for one install and one key, which means a person does not flicker
 * between builds, and a widening stage only ever adds installs.
 */

export interface RolloutStage {
  /** Cumulative share of installs, 1-100. */
  readonly percent: number
  /** How long to stay here before widening, in hours. */
  readonly hours: number
}

export interface RolloutPlan {
  readonly key: string
  readonly stages: readonly RolloutStage[]
  /** Crash-free session ratio below which the rollout halts; 0-1. */
  readonly haltBelowCrashFreeRatio: number
}

const MAX_STAGES = 5

/** Validate a plan: increasing percentages, ending at 100, at most 5 stages. */
export function validateRolloutPlan(plan: RolloutPlan): string[] {
  const problems: string[] = []
  if (!/^[a-z][a-z0-9.-]{1,59}$/.test(plan.key)) problems.push('key must be a lowercase token')
  if (plan.stages.length === 0 || plan.stages.length > MAX_STAGES) {
    problems.push(`a plan has 1 to ${MAX_STAGES} stages`)
  }
  let previous = 0
  for (const stage of plan.stages) {
    if (!Number.isInteger(stage.percent) || stage.percent <= previous || stage.percent > 100) {
      problems.push(
        `stage ${stage.percent}% must be an integer above ${previous}% and at most 100%`,
      )
    }
    if (!Number.isFinite(stage.hours) || stage.hours <= 0)
      problems.push('each stage states its hours')
    previous = stage.percent
  }
  if (plan.stages.length > 0 && plan.stages[plan.stages.length - 1]?.percent !== 100) {
    problems.push('the last stage is 100%')
  }
  if (
    !Number.isFinite(plan.haltBelowCrashFreeRatio) ||
    plan.haltBelowCrashFreeRatio <= 0 ||
    plan.haltBelowCrashFreeRatio >= 1
  ) {
    problems.push('haltBelowCrashFreeRatio is a ratio between 0 and 1')
  }
  return problems
}

/**
 * FNV-1a, 32-bit. Stable across platforms and releases; a hash that changed
 * between builds would move people between stages at random.
 */
export function stableHash(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash >>> 0
}

/** A bucket from 0 to 99 for one install and one key. */
export function rolloutBucket(installId: string, key: string): number {
  return stableHash(`${key}:${installId}`) % 100
}

/** Whether an install is inside a cumulative percentage. */
export function isInRollout(installId: string, key: string, percent: number): boolean {
  if (percent <= 0) return false
  if (percent >= 100) return true
  return rolloutBucket(installId, key) < percent
}

export interface RolloutSignals {
  readonly sessions: number
  readonly crashedSessions: number
}

/**
 * Whether a stage must halt. A stage with too few sessions is not evidence
 * either way, so it does not halt: silence must not stop a release, and a
 * handful of crashes must not look like a disaster.
 */
export function shouldHalt(
  plan: RolloutPlan,
  signals: RolloutSignals,
  minimumSessions = 200,
): { halt: boolean; crashFreeRatio: number | null; reason: string } {
  if (signals.sessions < minimumSessions) {
    return { halt: false, crashFreeRatio: null, reason: 'not-enough-sessions' }
  }
  const crashFree = 1 - signals.crashedSessions / signals.sessions
  if (crashFree < plan.haltBelowCrashFreeRatio) {
    return { halt: true, crashFreeRatio: crashFree, reason: 'crash-free-ratio-below-floor' }
  }
  return { halt: false, crashFreeRatio: crashFree, reason: 'above-floor' }
}

/**
 * The stage a plan is on after `hours` of rollout, and how long until the next
 * one. A plan that has finished reports the last stage and `null`.
 */
export function stageAt(
  plan: RolloutPlan,
  hours: number,
): { stage: RolloutStage; nextStageAtHours: number | null } {
  let elapsed = 0
  for (const stage of plan.stages) {
    elapsed += stage.hours
    if (hours < elapsed) return { stage, nextStageAtHours: elapsed }
  }
  const last = plan.stages[plan.stages.length - 1]
  if (!last) throw new Error('A rollout plan needs at least one stage')
  return { stage: last, nextStageAtHours: null }
}
