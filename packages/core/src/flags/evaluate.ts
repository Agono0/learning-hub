/**
 * Feature flags and rollouts (FFL-001 and FFL-002, spec 15.23).
 *
 * A flag gates a capability, reads from a cached snapshot so a check costs no
 * database read, and fails closed when the store is unreachable.
 *
 * The rules this module holds:
 *
 * - A flag has a name, what it gates, an owner and a created date, and every flag is
 *   listed in one place, so an unnamed or ownerless flag cannot exist (rule 1).
 * - Evaluation reads a cached snapshot refreshed on a stated interval, and the
 *   staleness bound is stated (rule 2).
 * - A flag defaults to off, and off means the capability behaves as if it did not
 *   exist: no route, no affordance, no event (rule 3).
 * - A check that cannot reach the store uses the last snapshot, and a flag missing
 *   from the snapshot is off, so an outage fails closed (rule 4).
 * - Server and client read the same snapshot (rule 5), and a flag names the surfaces
 *   it gates so a leftover flag is visible for cleanup (rule 6).
 * - A percentage rollout assigns each workspace deterministically from its id, so
 *   rising percentages never take the flag away from a workspace that had it
 *   (FFL-002 rule 1).
 */

export const FLAG_SNAPSHOT_INTERVAL_SECONDS = 30

export interface FlagDefinition {
  name: string
  gates: string
  ownerId: string
  createdAt: string
  surfaces: string[]
  rolloutPercent: number
}

export type FlagStore = { reachable: boolean; snapshot: Record<string, FlagDefinition> }

/** FFL-001 rules 1, 2 and 6: a flag cannot exist without a name, an owner and a surface. */
export function defineFlag(input: {
  name: string
  gates: string
  ownerId: string
  createdAt: string
  surfaces: readonly string[]
  rolloutPercent: number
}): { ok: true; flag: FlagDefinition } | { ok: false; reason: string } {
  if (input.name.trim() === '') return { ok: false, reason: 'a flag needs a name' }
  if (input.ownerId.trim() === '') return { ok: false, reason: 'a flag needs an owner' }
  if (input.surfaces.length === 0) {
    return { ok: false, reason: 'a flag names the surfaces it gates, or it is not a flag' }
  }
  if (input.rolloutPercent < 0 || input.rolloutPercent > 100) {
    return { ok: false, reason: 'a rollout share is between 0 and 100 percent' }
  }
  return {
    ok: true,
    flag: {
      name: input.name,
      gates: input.gates,
      ownerId: input.ownerId,
      createdAt: input.createdAt,
      surfaces: [...input.surfaces],
      rolloutPercent: input.rolloutPercent,
    },
  }
}

/** FFL-002 rule 1: a stable per-workspace bucket, so rising shares never take a flag away. */
export function rolloutBucket(workspaceId: string): number {
  let hash = 0
  for (let i = 0; i < workspaceId.length; i += 1) {
    hash = (hash * 31 + workspaceId.charCodeAt(i)) % 1000
  }
  return hash / 10
}

/**
 * Why the gate answered the way it did, as a code and the facts behind it.
 *
 * It used to be a sentence, and the sentence was English on an Arabic page: the panel painted the
 * route's own words. A code crosses the wire and the panel that shows it words it in the reader's
 * language. `rollout` carries the two numbers because that answer is about them, so no consumer has
 * to parse a sentence to find them.
 */
export type FlagGateReason =
  | { code: 'noSnapshot' }
  | { code: 'notInSnapshot' }
  | { code: 'offForEveryone' }
  | { code: 'onForEveryone' }
  | { code: 'rollout'; bucket: number; percent: number }

export interface FlagEvaluation {
  enabled: boolean
  reason: FlagGateReason
  source: 'snapshot' | 'last_good' | 'missing'
}

/** FFL-001 rules 2 to 5: the evaluation, with the outage behaviour stated. */
export function evaluateFlag(input: {
  flagName: string
  workspaceId: string
  store: FlagStore
  lastGoodSnapshot: Record<string, FlagDefinition> | null
}): FlagEvaluation {
  const snapshot = input.store.reachable ? input.store.snapshot : input.lastGoodSnapshot
  if (!snapshot)
    return { enabled: false, reason: { code: 'noSnapshot' }, source: 'missing' }
  const flag = snapshot[input.flagName]
  if (!flag)
    return { enabled: false, reason: { code: 'notInSnapshot' }, source: 'missing' }
  if (flag.rolloutPercent <= 0) {
    return {
      enabled: false,
      reason: { code: 'offForEveryone' },
      source: input.store.reachable ? 'snapshot' : 'last_good',
    }
  }
  if (flag.rolloutPercent >= 100) {
    return {
      enabled: true,
      reason: { code: 'onForEveryone' },
      source: input.store.reachable ? 'snapshot' : 'last_good',
    }
  }
  const bucket = rolloutBucket(input.workspaceId)
  return {
    enabled: bucket < flag.rolloutPercent,
    reason: { code: 'rollout', bucket, percent: flag.rolloutPercent },
    source: input.store.reachable ? 'snapshot' : 'last_good',
  }
}

/** FFL-001 rule 3: when a flag is off the capability has no route, no affordance and no event. */
export function gatedSurface(input: { enabled: boolean }): {
  route: boolean
  affordance: boolean
  event: boolean
} {
  return { route: input.enabled, affordance: input.enabled, event: input.enabled }
}

/** FFL-002 rule 2: the count that would gain the flag at the next step, before the step. */
export function rolloutPreview(input: {
  workspaceIds: readonly string[]
  fromPercent: number
  toPercent: number
}): { gaining: number; alreadyOn: number; total: number } {
  const total = input.workspaceIds.length
  const alreadyOn = input.workspaceIds.filter((id) => rolloutBucket(id) < input.fromPercent).length
  const onAfter = input.workspaceIds.filter((id) => rolloutBucket(id) < input.toPercent).length
  return { gaining: Math.max(0, onAfter - alreadyOn), alreadyOn, total }
}
