/**
 * The hosted-write plan guard (ENT-003; spec 15.2): the one call a route makes before a write that
 * could pass a hosted limit.
 *
 * The check runs before the write, on the same limit table the usage screen reads (ENT-003 rule 1),
 * and a refusal changes nothing (rule 2) because it throws before the caller touches a row. The
 * refusal carries PAPI-005's body shape with `plan.limit.exceeded` and the numbers a client needs to
 * act on: which limit, the usage, the cap, and the way forward (rule 3, rule 7).
 *
 * A caller passes the usage it can see. For a level meter (published pages, hosted bytes, seats) that
 * is the row count computed in the same request, never the meter table: a limit that is computable
 * exactly must not fail open while a meter row is missing, which is how the check stayed decorative
 * before this. Event meters (AI requests, automation runs) read their meter and increment after the
 * write succeeds.
 *
 * When the usage itself cannot be read the check allows the write and logs (rule 10), because a
 * metering outage must not stop the product.
 */
import { LIMIT_REFUSAL_CODE, checkHostedWrite } from '@learning-hub/core/plans'
import { resolveWorkspaceEntitlements } from '@learning-hub/db'
import { ApiError } from '@/lib/api'

export interface HostedWriteCheck {
  limitKey: string
  /** Current usage for this workspace, or null when the usage could not be read. */
  usage: number | null
  /** How many units this write adds; defaults to 1. A batch passes its size (rule 4). */
  pending?: number
  /** ISO reset moment for a windowed meter, so the refusal can say when waiting works. */
  resetAt?: string
  now?: string
}

/**
 * Refuse the write when it would pass a hard hosted limit. Returns quietly when it fits, so a route
 * reads `guardHostedWrite(...)` on the line before the write and nothing else.
 */
export function guardHostedWrite(input: HostedWriteCheck): void {
  const now = input.now ?? new Date().toISOString()
  const resolved = resolveWorkspaceEntitlements(now)
  const check = checkHostedWrite({
    limitKey: input.limitKey,
    entitlements: resolved.set,
    usage: input.usage,
    ...(input.pending !== undefined ? { pending: input.pending } : {}),
    ...(input.resetAt ? { resetAt: input.resetAt } : {}),
  })
  if (!check.ok) {
    const refusal = check.refusal
    throw new ApiError(
      403,
      refusal.message,
      {
        code: refusal.code,
        limitKey: refusal.limitKey,
        usage: refusal.usage,
        limit: refusal.limit,
        action: refusal.action,
        ...(refusal.resetAt ? { resetAt: refusal.resetAt } : {}),
        ...(refusal.fits !== undefined ? { fits: refusal.fits } : {}),
      },
      LIMIT_REFUSAL_CODE,
    )
  }
  // The logged line travels with the decision, so a caller cannot keep one and drop the other.
  if ('meterOutage' in check && check.meterOutage) console.warn(`[plan-guard] ${check.meterOutage}`)
}
