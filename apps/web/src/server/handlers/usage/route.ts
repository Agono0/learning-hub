/**
 * GET /api/usage — every meter with value, limit, state and reset (USE-001,
 * USE-002, USE-004; spec 15.3).
 *
 * One row per meter in the limit table that applies to the plan, and no
 * others (USE-004 rule 1). A meter with no data says "not measured" rather
 * than showing a confident zero (USE-001 rule 5). Meters at `near` or `over`
 * sort to the top (USE-004 rule 8). The timezone the windows were computed
 * in is named on every row (USE-002 rule 2); it comes from `?tz=` until the
 * billing timezone has a home (BIL-003), and an invalid name is a 400, never
 * a silent UTC swap.
 */
import { getLimit, serializeLimitValue } from '@learning-hub/core/plans'
import { METERS, meterReading, windowFor } from '@learning-hub/core/usage'
import { AUTOMATION_RUNS_LIMIT_KEY } from '@learning-hub/db/repos/automation-quota'
import {
  LOCAL_WORKSPACE_ID,
  readMeter,
  resolveWorkspaceEntitlements,
} from '@learning-hub/db/repos/plans-usage'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { automationRunsUsed } from '@/server/automation-usage'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

function validTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const tz = new URL(req.url).searchParams.get('tz') ?? 'UTC'
  if (!validTimeZone(tz)) {
    throw new ApiError(400, `invalid timezone "${tz}"; pass an IANA name such as Africa/Cairo`)
  }
  const now = new Date().toISOString()
  const resolved = resolveWorkspaceEntitlements(now)
  const plan = resolved.set.plan

  // The automation run cap is the one meter the engine enforces from the run rows themselves, and
  // nothing writes its meter row, so this endpoint reads the same figure the engine refuses on
  // (#2890). A quota that cannot be read leaves the row exactly as the meter table had it.
  const automationUsed = automationRunsUsed(LOCAL_WORKSPACE_ID, now)

  const rows = METERS.map((spec) => {
    const window = windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, tz, now)
    const stored = readMeter({
      limitKey: spec.limitKey,
      windowStart: window.start,
    })
    const reading = meterReading(
      spec,
      spec.limitKey === AUTOMATION_RUNS_LIMIT_KEY ? automationUsed : (stored?.value ?? null),
      plan,
      window,
    )
    const limit = getLimit(spec.limitKey)
    return {
      limitKey: spec.limitKey,
      unit: spec.unit,
      countingRule: spec.countingRule,
      value: reading.value,
      measured: reading.measured,
      state: reading.state,
      limit: limit ? serializeLimitValue(plan === 'paid' ? limit.paid : limit.free) : null,
      effectiveLimit: Number.isFinite(resolved.set.limits[spec.limitKey] ?? NaN)
        ? resolved.set.limits[spec.limitKey]
        : 'unlimited',
      window: { start: window.start, end: window.end, timeZone: window.timeZone },
      resetAt: window.end,
      updatedAt: stored?.updatedAt ?? null,
      perMember: spec.perMember,
    }
  })

  const rank = (state: string) => (state === 'over' ? 0 : state === 'near' ? 1 : 2)
  rows.sort((a, b) => rank(a.state) - rank(b.state))

  return Response.json({
    plan,
    timeZone: tz,
    generatedAt: now,
    source: resolved.source,
    meters: rows,
  })
})
