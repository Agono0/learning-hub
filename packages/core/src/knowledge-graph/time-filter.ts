/**
 * Filter by time and recency coloring (spec 05.22 KNW-366).
 *
 * The time field filters by created or updated within a fixed period list
 * (24 hours, 7 days, 30 days, 1 year) or a custom range of UTC days. Only
 * stored times are read, never content (rule 6). Presets store the range as
 * a relative period so a saved preset stays useful over time (rule 8).
 *
 * Recency coloring has four steps from today to older than a year, with a
 * labeled legend (rule 3).
 *
 * Pure: the clock is injected as `now` (ms).
 */

export const TIME_PERIODS = ['24h', '7d', '30d', '1y'] as const
export type RelativePeriod = (typeof TIME_PERIODS)[number]

/** A custom range of UTC days, both inclusive ISO `yyyy-mm-dd` (rule 2). */
export interface CustomPeriod {
  from: string
  to: string
}

export type TimePeriod = RelativePeriod | { custom: CustomPeriod }

const PERIOD_MS: Record<RelativePeriod, number> = {
  '24h': 86_400_000,
  '7d': 7 * 86_400_000,
  '30d': 30 * 86_400_000,
  '1y': 365 * 86_400_000,
}

const UTC_DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** Parses a stored period back into a TimePeriod; null when the shape is wrong. */
export function parseTimePeriod(raw: unknown): TimePeriod | null {
  if (typeof raw === 'string' && (TIME_PERIODS as readonly string[]).includes(raw)) {
    return raw as RelativePeriod
  }
  if (typeof raw === 'object' && raw !== null && 'custom' in raw) {
    const c = (raw as { custom: CustomPeriod }).custom
    if (
      typeof c?.from === 'string' &&
      typeof c?.to === 'string' &&
      UTC_DAY_RE.test(c.from) &&
      UTC_DAY_RE.test(c.to) &&
      c.from <= c.to
    ) {
      return { custom: { from: c.from, to: c.to } }
    }
  }
  return null
}

/** The [from, to] millisecond window a period covers, ending at `now`. */
export function periodRange(period: TimePeriod, now: number): { from: number; to: number } {
  if (typeof period === 'string') return { from: now - PERIOD_MS[period], to: now }
  // Custom ranges are UTC days: the end day runs to its last millisecond.
  const from = Date.parse(`${period.custom.from}T00:00:00.000Z`)
  const to = Date.parse(`${period.custom.to}T23:59:59.999Z`)
  return { from, to }
}

/** True when the ISO time falls inside the period. Null times never match. */
export function withinPeriod(iso: string | null, period: TimePeriod, now: number): boolean {
  if (!iso) return false
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return false
  const { from, to } = periodRange(period, now)
  return t >= from && t <= to
}

/**
 * The four recency steps (rule 3): 0 today, 1 this week, 2 this year,
 * 3 older than a year. Legend labels come from the lane i18n catalog under
 * `graph.recency.*`.
 */
export type RecencyBucket = 0 | 1 | 2 | 3

export const RECENCY_BUCKET_COUNT = 4

export function recencyBucket(updatedAt: string | null, now: number): RecencyBucket {
  if (!updatedAt) return 3
  const t = Date.parse(updatedAt)
  if (Number.isNaN(t) || t > now) return 3
  const age = now - t
  if (age < 86_400_000) return 0
  if (age < 7 * 86_400_000) return 1
  if (age < 365 * 86_400_000) return 2
  return 3
}

/** Buckets in legend order; mirrored in RTL by the UI. */
export const RECENCY_BUCKETS: readonly RecencyBucket[] = [0, 1, 2, 3]
