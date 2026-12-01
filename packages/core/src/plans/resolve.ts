/**
 * Plan -> entitlement set resolution (ENT-002, spec 15.2).
 *
 * A request is allowed by a RESOLVED SET, never by a plan name: the resolver
 * is the only place that knows plan names, and every check reads the plain
 * object it returns (rule 2). Resolution order is fixed (rule 1):
 *
 *   default free set -> the plan's set -> grants -> restrictions (always win)
 *
 * The set is a plain object of booleans and numbers so it can be logged
 * without leaking billing details (rule 9). When a plan id is unknown the
 * resolver returns the free set with a warning, never the most permissive
 * set (rule 8). Grants and restrictions both carry a reason and an author,
 * and a grant has an expiry (rules 6 and 7) — a trial is simply a grant
 * (ENT-005 rule 1), so the resolver needs no trial special case.
 */

import { LIMITS, getLimit, resolveLimitValue, type LimitValue } from './limits'

/** The plans the resolver knows. Unknown ids fall back to free with a warning. */
export const PLAN_IDS = ['free', 'paid'] as const
export type PlanId = (typeof PLAN_IDS)[number]

/**
 * The resolved set: every limit key mapped to its effective value, plus the
 * feature booleans a plan gates. Booleans keep hosted features readable as
 * `set.features['hosted_ai']` instead of a disguised limit with value 1.
 */
export interface EntitlementSet {
  /** The plan the set resolved from, for display only — never branch on it. */
  plan: PlanId
  /** Effective value per limit key, `Infinity` for the unlimited sentinel. */
  limits: Record<string, number>
  /** Hosted feature switches (true = available). */
  features: Record<string, boolean>
  /** Keys the current resolution restricted, for the admin panel. */
  restricted: string[]
  /** Warnings produced while resolving (unknown plan id, expired grant kept). */
  warnings: string[]
}

/** A grant adds to the plan's set: a trial, a support credit, a beta flag. */
export interface EntitlementGrant {
  /** Limit key or feature name this grant raises/enables. */
  key: string
  /** New value for a limit key; `true` for a feature switch. */
  value: LimitValue | boolean
  reason: string
  author: string
  /** ISO time after which the grant no longer applies. */
  expiresAt: string
}

/** A restriction subtracts, and always wins over a grant (rule 1). */
export interface EntitlementRestriction {
  key: string
  value: LimitValue | boolean
  reason: string
  author: string
}

export interface ResolveInput {
  planId: string
  grants?: readonly EntitlementGrant[]
  restrictions?: readonly EntitlementRestriction[]
  /** ISO time of resolution; expired grants do not apply. */
  now: string
}

/** Hosted features a plan can gate. Local features are never listed (PLN-001). */
export const HOSTED_FEATURES = [
  'hosted_ai',
  'hosted_publish',
  'hosted_sync',
  // PMK-001 (spec 14.115): a paid plan may remove the platform's credit line
  // from its published forms and sites.
  'remove_platform_mark',
] as const

function baseSet(plan: PlanId): EntitlementSet {
  const limits: Record<string, number> = {}
  for (const limit of LIMITS) {
    limits[limit.key] = resolveLimitValue(plan === 'paid' ? limit.paid : limit.free)
  }
  const features: Record<string, boolean> = {}
  for (const feature of HOSTED_FEATURES) features[feature] = plan === 'paid'
  return { plan, limits, features, restricted: [], warnings: [] }
}

/** Apply one override entry (a grant or a restriction) to a set in place. */
function applyOverride(
  set: EntitlementSet,
  key: string,
  value: LimitValue | boolean,
  warnings: string[],
  source: string,
): void {
  if (typeof value === 'boolean') {
    if (key in set.features) set.features[key] = value
    else warnings.push(`${source} names an unknown feature "${key}"; ignored`)
    return
  }
  if (getLimit(key) === null) {
    warnings.push(`${source} names an unknown limit "${key}"; ignored`)
    return
  }
  set.limits[key] = resolveLimitValue(value)
}

/**
 * Resolve a workspace's entitlement set.
 *
 * Grants apply in list order, each raising one key; restrictions apply last
 * and win even over a grant on the same key (rule 1). An expired grant is
 * skipped silently; a grant whose expiry is malformed applies never and adds
 * a warning, because a guessed expiry could outlast the real one.
 */
export function resolveEntitlements(input: ResolveInput): EntitlementSet {
  const warnings: string[] = []
  let plan: PlanId = 'free'
  if (input.planId === 'paid') plan = 'paid'
  else if (input.planId !== 'free') {
    warnings.push(`unknown plan id "${input.planId}"; resolved as free`)
  }
  const set = baseSet(plan)

  const nowMs = Date.parse(input.now)
  for (const grant of input.grants ?? []) {
    const expiry = Date.parse(grant.expiresAt)
    if (Number.isNaN(expiry)) {
      warnings.push(`grant on "${grant.key}" has an unreadable expiry; not applied`)
      continue
    }
    if (expiry <= nowMs) continue
    applyOverride(set, grant.key, grant.value, warnings, 'grant')
  }

  for (const restriction of input.restrictions ?? []) {
    const before =
      typeof restriction.value === 'boolean'
        ? set.features[restriction.key]
        : set.limits[restriction.key]
    applyOverride(set, restriction.key, restriction.value, warnings, 'restriction')
    const after =
      typeof restriction.value === 'boolean'
        ? set.features[restriction.key]
        : set.limits[restriction.key]
    if (before !== after) set.restricted.push(restriction.key)
  }

  set.warnings = warnings
  return set
}

/**
 * How long a cached set stays authoritative after a plan change (rule 3), and
 * how long the last known set survives an unreachable billing system before
 * the workspace falls back to free (rule 4). Both live here so the UI and the
 * repo quote the same numbers.
 */
export const RESOLVE_CACHE_WINDOW_SECONDS = 300
export const RESOLVE_GRACE_SECONDS = 7 * 86_400

export type CachedResolveSource = 'fresh' | 'cached' | 'grace' | 'fallback-free'

/**
 * Decide what a stored resolution means right now (rule 3 and 4).
 *
 * - `fresh`: resolved within the cache window; use it.
 * - `cached`: past the window but the billing system answered; re-resolve.
 * - `grace`: billing unreachable within the grace period; keep the last set.
 * - `fallback-free`: grace expired; free set, reads never blocked (rule 5).
 */
export function cachedResolveSource(
  resolvedAt: string,
  now: string,
  billingReachable: boolean,
): CachedResolveSource {
  const ageSeconds = (Date.parse(now) - Date.parse(resolvedAt)) / 1000
  if (ageSeconds <= RESOLVE_CACHE_WINDOW_SECONDS) return 'fresh'
  if (billingReachable) return 'cached'
  if (ageSeconds <= RESOLVE_GRACE_SECONDS) return 'grace'
  return 'fallback-free'
}
