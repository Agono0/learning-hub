/**
 * Trials (ENT-005, spec 15.2).
 *
 * A trial is a GRANT with an expiry, not a separate plan, so the resolver
 * needs no special case (rule 1). The length lives in the limit table under
 * `trial_days`, not in code (rule 9). Ending a trial never deletes data and
 * never blocks reading (rule 3, PLN-001). A second trial is refused by
 * default; support can override with a recorded reason (rule 4). Starting a
 * trial is a server decision with an audit row (rule 5) — the repo writes
 * that row; this module only decides.
 */

import { getLimit, resolveLimitValue } from './limits'
import type { EntitlementGrant } from './resolve'

export interface TrialDecision {
  ok: boolean
  /** The grant to store when ok; the resolver applies it until expiresAt. */
  grant?: EntitlementGrant
  /** Why a start was refused, for the API message. */
  reason?: string
}

export interface TrialInput {
  /** ISO start time. */
  now: string
  /** True when this workspace already had a trial (rule 4). */
  hadTrialBefore: boolean
  /** Support override with its reason; absent means the default applies. */
  supportOverride?: { author: string; reason: string }
  /** Who asked, recorded as the grant's author. */
  requestedBy: string
}

/** Seconds in one day. */
const DAY_SECONDS = 86_400

/** The trial length in seconds, read from the limit table (rule 9). */
export function trialLengthSeconds(): number {
  const limit = getLimit('trial_days')
  if (!limit) throw new Error('trial_days is missing from the limit table')
  return resolveLimitValue(limit.free)
}

/**
 * Decide whether a trial starts, and build its grant.
 *
 * The grant raises every hosted feature switch to true; limits keep their
 * paid values through the plan column, so the grant only needs the features
 * a free plan lacks. The end date is part of the grant, visible from day one
 * (rule 2).
 */
export function decideTrialStart(input: TrialInput): TrialDecision {
  if (input.hadTrialBefore && !input.supportOverride) {
    return {
      ok: false,
      reason:
        'this workspace already had a trial; support can grant another with a recorded reason',
    }
  }
  const startMs = Date.parse(input.now)
  if (Number.isNaN(startMs)) return { ok: false, reason: 'invalid start time' }
  const expiresAt = new Date(startMs + trialLengthSeconds() * 1000).toISOString()
  const author = input.supportOverride?.author ?? input.requestedBy
  const reason = input.supportOverride
    ? `repeat trial granted by support: ${input.supportOverride.reason}`
    : 'trial started'
  return {
    ok: true,
    grant: {
      key: 'hosted_ai',
      value: true,
      reason,
      author,
      expiresAt,
    },
  }
}

/** All feature grants a trial carries (hosted AI, publishing and sync). */
export function trialGrants(input: TrialInput): EntitlementGrant[] {
  const decision = decideTrialStart(input)
  if (!decision.ok || !decision.grant) return []
  return ['hosted_ai', 'hosted_publish', 'hosted_sync'].map((key) => ({
    ...decision.grant!,
    key,
  }))
}

export interface TrialState {
  active: boolean
  expiresAt: string
  /** Whole days remaining, floored; 0 on the last day. */
  daysRemaining: number
  /** True during the last seven days, when the app reminds once per day (rule 6). */
  inFinalWeek: boolean
}

/** Where a trial stands at a moment; the test moves a fixed clock (rule 10). */
export function trialState(grant: Pick<EntitlementGrant, 'expiresAt'>, now: string): TrialState {
  const nowMs = Date.parse(now)
  const endMs = Date.parse(grant.expiresAt)
  const remainingSeconds = Math.max(0, (endMs - nowMs) / 1000)
  return {
    active: endMs > nowMs,
    expiresAt: grant.expiresAt,
    daysRemaining: Math.floor(remainingSeconds / DAY_SECONDS),
    inFinalWeek: endMs > nowMs && remainingSeconds <= 7 * DAY_SECONDS,
  }
}
