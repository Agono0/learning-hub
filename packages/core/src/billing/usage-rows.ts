/**
 * The usage section of /billing, as rows (B6, spec 15: USE-001, USE-004, LMT-001, LMT-002, ENT-004).
 *
 * This module only reads. `GET /api/usage` already decided each meter's value, whether it was
 * measured, its state against the limit, the limit that is enforced and the reset instant, from
 * `readMeter` and the resolved entitlements. A usage number that disagrees with what the limit
 * enforces is worse than no number, so nothing here recomputes a count or a limit: it names the
 * state a person reads ("not measured" is its own state, never a confident zero), orders the rows,
 * and turns the refusal the AI gate throws into the same words.
 */

/** One meter as `GET /api/usage` returns it; only the fields a row reads. */
export interface UsageMeterInput {
  limitKey: string
  unit: string
  value: number | null
  measured: boolean
  state: 'under' | 'near' | 'over'
  /** The enforced limit: a number, or `unlimited`. */
  effectiveLimit: number | 'unlimited'
  resetAt: string | null
}

export type UsageRowKind = 'not-measured' | 'under' | 'near' | 'over'

export interface UsageRow {
  limitKey: string
  unit: string
  kind: UsageRowKind
  used: number | null
  /** Null when the plan sets no cap on this meter. */
  limit: number | null
  /** Used over limit, clamped to 0..1; null when there is nothing to divide by. */
  share: number | null
  /** The reset instant, or null for a level meter with no reset. */
  resetAt: string | null
}

/** One meter as a row. A meter nobody has recorded is "not measured", whatever the state says. */
export function usageRow(meter: UsageMeterInput): UsageRow {
  const limit = typeof meter.effectiveLimit === 'number' ? meter.effectiveLimit : null
  const kind: UsageRowKind = !meter.measured ? 'not-measured' : meter.state
  const share =
    meter.measured && meter.value !== null && limit !== null && limit > 0
      ? Math.min(1, Math.max(0, meter.value / limit))
      : null
  return {
    limitKey: meter.limitKey,
    unit: meter.unit,
    kind,
    used: meter.measured ? meter.value : null,
    limit,
    share,
    resetAt: meter.resetAt,
  }
}

const RANK: Readonly<Record<UsageRowKind, number>> = {
  over: 0,
  near: 1,
  under: 2,
  'not-measured': 3,
}

/** Over first, then near, then the rest; a stable order inside a state (USE-004 rule 8). */
export function usageRows(meters: readonly UsageMeterInput[]): UsageRow[] {
  return meters
    .map((meter, index) => ({ row: usageRow(meter), index }))
    .sort((a, b) => RANK[a.row.kind] - RANK[b.row.kind] || a.index - b.index)
    .map((entry) => entry.row)
}

/** Bytes in the largest binary unit that keeps the figure under 1024, to one decimal. Integer math. */
export function bytesLabel(bytes: number): {
  value: string
  unit: 'B' | 'KB' | 'MB' | 'GB' | 'TB'
} {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'] as const
  let index = 0
  let scaled = bytes
  while (scaled >= 1024 && index < units.length - 1) {
    scaled /= 1024
    index += 1
  }
  const tenths = Math.round(scaled * 10)
  const value =
    index === 0 ? String(Math.round(scaled)) : `${Math.trunc(tenths / 10)}.${tenths % 10}`
  return { value, unit: units[index] as (typeof units)[number] }
}

/** The one limit key the AI gate refuses on, and the code it throws (`plan.limit.exceeded`). */
export const PLAN_LIMIT_CODE = 'plan.limit.exceeded'

export interface PlanLimitRefusal {
  limitKey: string
  usage: number
  limit: number
  /** The reset instant when the meter has a window; null for a level meter. */
  resetAt: string | null
}

/**
 * Reads the refusal off a failed request, or returns null when the failure is something else. It
 * accepts the shape the transport throws (`code` and `detail` on the error) and refuses a payload
 * that lacks a limit key or the two numbers, so a half-formed error never becomes a confident
 * "your requests are used up".
 */
export function planLimitRefusal(error: unknown): PlanLimitRefusal | null {
  if (typeof error !== 'object' || error === null) return null
  const candidate = error as { code?: unknown; detail?: unknown }
  if (candidate.code !== PLAN_LIMIT_CODE) return null
  const detail = candidate.detail
  if (typeof detail !== 'object' || detail === null) return null
  const d = detail as Record<string, unknown>
  if (typeof d.limitKey !== 'string' || typeof d.usage !== 'number' || typeof d.limit !== 'number')
    return null
  return {
    limitKey: d.limitKey,
    usage: d.usage,
    limit: d.limit,
    resetAt: typeof d.resetAt === 'string' ? d.resetAt : null,
  }
}
