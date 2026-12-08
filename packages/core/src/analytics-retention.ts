/**
 * Analytics data retention (ANL-002): how long daily metric rows stay on this
 * device. The learner picks a window (90 days, 1 year, or forever). Rows older
 * than the window roll up into monthly totals before the daily detail goes, so
 * long-term charts survive and per-day detail does not.
 *
 * Decisions recorded here:
 *  - A window of N days keeps the last N days, today included. "1y" is 365 days.
 *  - The rollup keeps only a month, its total and its count of active days.
 *    It never keeps a per-day row.
 *  - "forever" is the default and keeps every row.
 *  - A window change applies going forward. `planRetention` reports how many
 *    older rows the new window would roll up, so the cleanup action can show
 *    the count in one step. It does not delete anything.
 *
 * Pure module: no I/O, no clock reads. `today` is always a parameter.
 */
import type { MetricDay } from './metrics'

export const RETENTION_WINDOWS = ['90d', '1y', 'forever'] as const
export type RetentionWindow = (typeof RETENTION_WINDOWS)[number]

export const DEFAULT_RETENTION_WINDOW: RetentionWindow = 'forever'

/** One validation problem: where it is, and what is wrong. */
export interface RetentionIssue {
  path: (string | number)[]
  message: string
}

export type RetentionParse =
  { success: true; data: RetentionWindow } | { success: false; error: { issues: RetentionIssue[] } }

/**
 * The retention window, validated without a schema library. Exposes `safeParse` and `parse`
 * because those are the shapes a caller uses, and answers what the enum schema answered:
 * an unknown window is `Invalid option: expected one of "90d"|"1y"|"forever"`.
 */
export const retentionWindowSchema = {
  /** The windows themselves: a caller reads the enum's members, not only its parser. */
  options: RETENTION_WINDOWS,
  safeParse(raw: unknown): RetentionParse {
    if (typeof raw === 'string' && (RETENTION_WINDOWS as readonly string[]).includes(raw)) {
      return { success: true, data: raw as RetentionWindow }
    }
    return {
      success: false,
      error: {
        issues: [
          {
            path: [],
            message: `Invalid option: expected one of ${RETENTION_WINDOWS.map((w) => `"${w}"`).join('|')}`,
          },
        ],
      },
    }
  },
  parse(raw: unknown): RetentionWindow {
    const parsed = retentionWindowSchema.safeParse(raw)
    if (parsed.success) return parsed.data
    throw Object.assign(
      new Error(`Invalid retention window: ${JSON.stringify(parsed.error.issues)}`),
      {
        issues: parsed.error.issues,
      },
    )
  },
}

/** Days kept for each finite window, today included. */
const WINDOW_DAYS: Readonly<Record<Exclude<RetentionWindow, 'forever'>, number>> = {
  '90d': 90,
  '1y': 365,
}

const DAY_MS = 24 * 60 * 60 * 1000
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** One calendar month rolled up from older daily rows. Holds no per-day detail. */
export interface MonthRollup {
  /** `YYYY-MM` */
  month: string
  /** Sum of the rolled-up daily values for this month, in the order the rows arrived. */
  total: number
  /** Number of daily rows that were rolled up into this month. */
  activeDays: number
}

export interface RetentionPlan {
  window: RetentionWindow
  /** First day that stays as daily detail, or null when the window is "forever". */
  cutoffDay: string | null
  /** Daily rows inside the window, ascending by day. */
  keep: MetricDay[]
  /** Monthly aggregates for the rows older than the cutoff, ascending by month. */
  rollups: MonthRollup[]
  /** How many older daily rows the window would roll up. Zero for "forever". */
  removedRows: number
}

function assertDay(day: string, label: string): void {
  if (!DAY_RE.test(day)) throw new RangeError(`${label} must be YYYY-MM-DD, got "${day}"`)
  const ms = Date.parse(`${day}T00:00:00Z`)
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== day) {
    throw new RangeError(`${label} is not a real calendar day: "${day}"`)
  }
}

function shiftDay(day: string, deltaDays: number): string {
  const ms = Date.parse(`${day}T00:00:00Z`) + deltaDays * DAY_MS
  return new Date(ms).toISOString().slice(0, 10)
}

/**
 * The first day that stays as daily detail for a window ending today, or null
 * for "forever". For "90d" and today 2026-12-03 this is 2026-09-05, so the
 * kept days are 2026-09-05 through 2026-12-03: 90 days including today.
 */
export function retentionCutoffDay(today: string, window: RetentionWindow): string | null {
  assertDay(today, 'today')
  if (window === 'forever') return null
  return shiftDay(today, -(WINDOW_DAYS[window] - 1))
}

/** Roll daily rows up by calendar month, ascending by month. Sums every row. */
export function rollupMonthly(days: readonly MetricDay[]): MonthRollup[] {
  const byMonth = new Map<string, MonthRollup>()
  for (const row of days) {
    assertDay(row.day, 'day')
    const month = row.day.slice(0, 7)
    const current = byMonth.get(month) ?? { month, total: 0, activeDays: 0 }
    current.total += row.value
    current.activeDays += 1
    byMonth.set(month, current)
  }
  return [...byMonth.values()].sort((a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0))
}

/**
 * Split daily rows into the detail that stays and the monthly rollup of what
 * goes. The rollup and the kept rows together reproduce every month's total.
 */
export function planRetention(
  days: readonly MetricDay[],
  today: string,
  window: RetentionWindow,
): RetentionPlan {
  const cutoffDay = retentionCutoffDay(today, window)
  if (cutoffDay === null) {
    return {
      window,
      cutoffDay: null,
      keep: [...days].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)),
      rollups: [],
      removedRows: 0,
    }
  }
  const keep: MetricDay[] = []
  const older: MetricDay[] = []
  for (const row of days) {
    assertDay(row.day, 'day')
    if (row.day < cutoffDay) older.push(row)
    else keep.push(row)
  }
  keep.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  return { window, cutoffDay, keep, rollups: rollupMonthly(older), removedRows: older.length }
}
