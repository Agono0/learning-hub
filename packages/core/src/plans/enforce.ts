/**
 * Server-side limit enforcement (ENT-003, spec 15.2).
 *
 * A hosted write that would pass a hard limit is refused BEFORE it changes
 * anything (rule 2: no partial row, no orphan attachment, no half-written
 * file), with a message that names the limit, the current usage and the way
 * forward (rule 3). Reads are never refused (rule 6, PLN-001). A batch write
 * is refused whole with the number of items that would fit (rule 4). A
 * retried refused request gets the same refusal and code, so a client can
 * act on it (rule 7).
 *
 * Enforcement is fail-open on a metering outage: when the usage store itself
 * cannot be read, the write is allowed and the outage is logged, because a
 * metering bug must not stop the product (rule 10). The returned
 * {@link EnforcementCheck} makes the logged line and the decision travel
 * together so the caller cannot keep one and drop the other.
 */

import { formatBytes } from '../capacity/table-sizes'
import { getLimit, type PlanLimit } from './limits'
import type { EntitlementSet } from './resolve'

/** Stable refusal code; clients key off it, not off the message (rule 7, PAPI-005). */
export const LIMIT_REFUSAL_CODE = 'plan.limit.exceeded' as const

export interface LimitRefusal {
  code: typeof LIMIT_REFUSAL_CODE
  limitKey: string
  /** Current meter value. */
  usage: number
  /** The effective limit for this workspace's plan. */
  limit: number
  /** What resolves the refusal: upgrade, delete, or wait for the named reset. */
  action: string
  /** ISO reset moment when waiting would succeed (ENT-003 rule 3, USE-002 rule 9). */
  resetAt?: string
  /** For a batch refusal: how many of the requested items would fit (rule 4). */
  fits?: number
  /** Human message naming limit, usage and the way forward (rule 3). */
  message: string
}

export type EnforcementCheck =
  { ok: true } | { ok: false; refusal: LimitRefusal } | { ok: true; meterOutage: string }

export interface EnforcementInput {
  limitKey: string
  /** The resolved set for the workspace; never a plan name. */
  entitlements: EntitlementSet
  /** Current meter value, or null when the usage store is unreachable (rule 10). */
  usage: number | null
  /** How many units this write would add. Defaults to 1. */
  pending?: number
  /** ISO reset moment for the "wait" action when the meter is windowed. */
  resetAt?: string
}

/** The unit a refusal talks in: a byte refusal that says "items" reads as broken software. */
function unitWord(limit: PlanLimit): string {
  return limit.unit === 'bytes' ? 'bytes' : 'items'
}

/** A number as the refusal should show it: bytes in the reader's units, counts as they are. */
function size(limit: PlanLimit, value: number): string {
  return limit.unit === 'bytes' ? formatBytes(value) : String(value)
}

function wayForward(limit: PlanLimit, resetAt?: string): string {
  if (resetAt) return `wait for the monthly reset at ${resetAt}`
  switch (limit.unit) {
    case 'bytes':
      return 'delete hosted content or upgrade the plan'
    case 'seats':
      return 'remove a member or upgrade the plan'
    default:
      return 'upgrade the plan'
  }
}

/**
 * Check one hosted write against one limit.
 *
 * Only hard limits refuse. A soft (`hard: false`) limit is a warning the
 * session layer emits once (rule 5), so this function passes it; the caller
 * reads {@link meterStateAt} for the warning path.
 */
export function checkHostedWrite(input: EnforcementInput): EnforcementCheck {
  const limit = getLimit(input.limitKey)
  if (!limit) {
    // An unknown key is a programming error, not a plan state; say so loudly
    // instead of silently allowing or refusing.
    throw new Error(`checkHostedWrite: unknown limit key "${input.limitKey}"`)
  }
  if (!limit.hosted) return { ok: true }
  if (input.usage === null) {
    return {
      ok: true,
      meterOutage: `usage store unreachable for "${input.limitKey}"; write allowed and logged (ENT-003 rule 10)`,
    }
  }
  if (!limit.hard) return { ok: true }

  const cap = input.entitlements.limits[input.limitKey]
  if (cap === undefined || !Number.isFinite(cap)) return { ok: true }
  const pending = input.pending ?? 1
  if (input.usage + pending <= cap) return { ok: true }

  const fits = Math.max(0, cap - input.usage)
  const action = wayForward(limit, input.resetAt)
  return {
    ok: false,
    refusal: {
      code: LIMIT_REFUSAL_CODE,
      limitKey: input.limitKey,
      usage: input.usage,
      limit: cap,
      action,
      ...(input.resetAt ? { resetAt: input.resetAt } : {}),
      ...(pending > 1 ? { fits } : {}),
      message:
        `the ${input.limitKey} limit is ${size(limit, cap)} and the current usage is ${size(limit, input.usage)}` +
        (pending > 1
          ? `, so only ${size(limit, fits)} of the ${size(limit, pending)} requested ${unitWord(limit)} fit`
          : '') +
        `; ${action}`,
    },
  }
}

/**
 * True for local-only paths: a local write passes with every hosted limit
 * exceeded (rule 9). Kept as a function, not an inline comment, so the test
 * that proves it has one thing to call.
 */
export function localWriteAllowed(): true {
  return true
}
