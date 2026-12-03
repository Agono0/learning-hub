/**
 * Capacity and size (spec 22/10 REL-1101 … REL-1108, 22/19 REL-2101 … REL-2105).
 *
 * Where the space goes, what grows, and what the app does when it gets close to
 * a limit. The numbers come from the database's own page counts and from row
 * counts per table; nothing here estimates a size from a file path, because a
 * file path says nothing about what is inside it.
 *
 * Two rules shape the module: a limit is stated before it bites, and being near
 * a limit is a different state from being at it, so a screen can warn without
 * blocking work.
 */

export interface TableSize {
  readonly table: string
  readonly rows: number
  readonly bytes: number
}

export interface DatabaseSizeReport {
  /** Bytes the file occupies, free pages included. */
  readonly totalBytes: number
  /** Bytes live pages occupy. */
  readonly usedBytes: number
  /** Bytes in free pages: space a vacuum could return. */
  readonly freeBytes: number
  /** Tables, largest first. */
  readonly tables: readonly TableSize[]
  /** The share of the file that is free pages, 0-1. */
  readonly freeShare: number
  /** True when a vacuum would return a meaningful amount (over 10%). */
  readonly vacuumWorthwhile: boolean
}

/** Bytes per page SQLite reports; kept here so a report reads the same everywhere. */
export const DEFAULT_PAGE_SIZE = 4096

/**
 * Build the size report from page counts and per-table sizes (REL-1101,
 * REL-2101, REL-2104). `pageCount` includes free pages, which is why the used
 * figure is page count minus free pages.
 */
export function databaseSizeReport(input: {
  pageSize?: number
  pageCount: number
  freePages: number
  tables: readonly TableSize[]
}): DatabaseSizeReport {
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE
  const totalBytes = Math.max(0, input.pageCount) * pageSize
  const freeBytes = Math.min(totalBytes, Math.max(0, input.freePages) * pageSize)
  const usedBytes = totalBytes - freeBytes
  const tables = [...input.tables].sort(
    (a, b) => b.bytes - a.bytes || a.table.localeCompare(b.table),
  )
  const freeShare = totalBytes === 0 ? 0 : freeBytes / totalBytes
  return {
    totalBytes,
    usedBytes,
    freeBytes,
    tables,
    freeShare,
    vacuumWorthwhile: freeShare >= 0.1,
  }
}

export interface GrowthSample {
  /** ISO date or instant. */
  readonly at: string
  readonly bytes: number
}

/**
 * Bytes per day from the first and last sample (REL-1102). Fewer than two
 * samples is not growth, it is one measurement, and the answer says so.
 */
export function growthPerDay(samples: readonly GrowthSample[]): number | null {
  if (samples.length < 2) return null
  const sorted = [...samples].sort((a, b) => a.at.localeCompare(b.at))
  const first = sorted[0]!
  const last = sorted[sorted.length - 1]!
  const days = (Date.parse(last.at) - Date.parse(first.at)) / 86_400_000
  if (!Number.isFinite(days) || days <= 0) return null
  return (last.bytes - first.bytes) / days
}

/**
 * How long until a cap, at the current rate. A negative or flat rate never
 * reaches the cap, which is reported as null rather than a made-up date.
 */
export function daysUntilLimit(
  currentBytes: number,
  limitBytes: number,
  perDay: number | null,
): number | null {
  if (perDay === null || perDay <= 0) return null
  const remaining = limitBytes - currentBytes
  if (remaining <= 0) return 0
  return remaining / perDay
}

export type LimitState = 'ok' | 'near' | 'at-limit'

/** Near is 80% of the limit by default; at the limit is 100% or more (REL-1106). */
export function limitState(value: number, limit: number, warnAt = 0.8): LimitState {
  if (limit <= 0) return 'at-limit'
  if (value >= limit) return 'at-limit'
  if (value >= limit * warnAt) return 'near'
  return 'ok'
}

export interface RequestBudget {
  readonly feature: string
  /** Requests allowed in one window. */
  readonly limit: number
  readonly windowMs: number
}

export interface RequestUsage {
  readonly feature: string
  readonly used: number
  /** When the window started. */
  readonly windowStartMs: number
}

export interface BudgetVerdict {
  readonly allowed: boolean
  readonly remaining: number
  /** Milliseconds to wait when blocked; 0 when allowed. */
  readonly retryAfterMs: number
}

/**
 * Decide one request against its budget (REL-1104). The wait is the rest of
 * the window, so a client is told something it can honour instead of "later".
 */
export function checkRequestBudget(
  budget: RequestBudget,
  usage: RequestUsage,
  nowMs: number,
): BudgetVerdict {
  const elapsed = nowMs - usage.windowStartMs
  if (elapsed >= budget.windowMs || elapsed < 0) {
    return { allowed: true, remaining: budget.limit, retryAfterMs: 0 }
  }
  if (usage.used < budget.limit) {
    return { allowed: true, remaining: budget.limit - usage.used, retryAfterMs: 0 }
  }
  return { allowed: false, remaining: 0, retryAfterMs: Math.max(0, budget.windowMs - elapsed) }
}

/** The budgets the app states before they bite. Per user, per window. */
export const REQUEST_BUDGETS: readonly RequestBudget[] = [
  { feature: 'ai-call', limit: 60, windowMs: 3_600_000 },
  { feature: 'search', limit: 600, windowMs: 3_600_000 },
  { feature: 'export', limit: 5, windowMs: 3_600_000 },
  { feature: 'share-publish', limit: 20, windowMs: 3_600_000 },
]

/** The budget for a feature, or undefined when it has none (which is a finding). */
export function budgetFor(feature: string): RequestBudget | undefined {
  return REQUEST_BUDGETS.find((budget) => budget.feature === feature)
}

export interface CleanupCandidate {
  readonly id: string
  readonly table: string
  /** Last time anything read or wrote it. */
  readonly lastUsedAtMs: number
  readonly bytes: number
}

export interface CleanupPlan {
  readonly ids: readonly string[]
  readonly bytesFreed: number
  /** Rows left because they are still in use. */
  readonly kept: number
}

/**
 * Plan a cleanup of rows nothing has used (REL-1107). Only rows older than the
 * grace period qualify, and the plan is capped so a run stays short.
 */
export function planCleanup(
  candidates: readonly CleanupCandidate[],
  nowMs: number,
  options: { keepDays?: number; limit?: number } = {},
): CleanupPlan {
  const keepDays = options.keepDays ?? 30
  const limit = options.limit ?? 500
  const cutoff = nowMs - keepDays * 86_400_000
  const stale = candidates
    .filter((candidate) => candidate.lastUsedAtMs < cutoff)
    .sort((a, b) => a.lastUsedAtMs - b.lastUsedAtMs || a.id.localeCompare(b.id))
  const batch = stale.slice(0, Math.max(0, Math.floor(limit)))
  return {
    ids: batch.map((candidate) => candidate.id),
    bytesFreed: batch.reduce((sum, candidate) => sum + candidate.bytes, 0),
    kept: candidates.length - batch.length,
  }
}

export interface CapacityReportRow {
  readonly name: string
  readonly value: string
  readonly state: LimitState
}

export interface CapacityReport {
  readonly rows: readonly CapacityReportRow[]
  /** True when any row is near or at a limit; the page leads with these. */
  readonly attention: boolean
}

/**
 * The page a person can act on (REL-1108): the database size, the biggest
 * table, free space and each stated budget, with near and at-limit rows first.
 */
export function buildCapacityReport(input: {
  size: DatabaseSizeReport
  largestLimitBytes: number
  budgets: readonly { feature: string; used: number; limit: number }[]
}): CapacityReport {
  const kb = (bytes: number): string => `${Math.round(bytes / 1024)} kB`
  const rows: CapacityReportRow[] = [
    {
      name: 'database',
      value: `${kb(input.size.totalBytes)} (${kb(input.size.freeBytes)} free)`,
      state: limitState(input.size.totalBytes, input.largestLimitBytes),
    },
    ...(input.size.tables[0]
      ? [
          {
            name: `largest table: ${input.size.tables[0].table}`,
            value: `${input.size.tables[0].rows} rows, ${kb(input.size.tables[0].bytes)}`,
            state: 'ok' as LimitState,
          },
        ]
      : []),
    ...input.budgets.map((budget) => ({
      name: `budget: ${budget.feature}`,
      value: `${budget.used} of ${budget.limit}`,
      state: limitState(budget.used, budget.limit),
    })),
  ]
  const attention = rows.some((row) => row.state !== 'ok')
  const ordered = [...rows].sort((a, b) => {
    const rank = (state: LimitState): number =>
      state === 'at-limit' ? 0 : state === 'near' ? 1 : 2
    return rank(a.state) - rank(b.state)
  })
  return { rows: ordered, attention }
}

/**
 * What the app does on a device with very little space left (REL-2105). Below
 * the floor it refuses writes it can defer and says so; it never deletes a
 * user's data to make room.
 */
export const LOW_SPACE_FLOOR_BYTES = 50 * 1024 * 1024

export function lowSpaceAdvice(freeBytes: number): {
  state: LimitState
  messageKey: string
} {
  if (freeBytes <= 0) return { state: 'at-limit', messageKey: 'storage.full' }
  if (freeBytes < LOW_SPACE_FLOOR_BYTES) return { state: 'near', messageKey: 'storage.low' }
  return { state: 'ok', messageKey: 'storage.ok' }
}
