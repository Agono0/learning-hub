/**
 * Pure labels and tints for the Momentum and Review loop widgets
 * (spec 06/399 DSG-39902, DSG-39900 and 06/403 DSG-40303).
 */

/** "1 review", "0 reviews", "2 reviews". */
export function countLabel(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** Heatmap tint share: 15 percent plus 85 percent of the busiest day; 15 when the max is 0. */
export function heatTintPercent(count: number, max: number): number {
  const share = max > 0 ? Math.min(1, Math.max(0, count / max)) : 0
  return Math.round((0.15 + 0.85 * share) * 100)
}

/** True when no day in the series has a review, so the widget says so in words. */
export function heatmapIsEmpty(points: { count: number }[]): boolean {
  return points.every((p) => !(p.count > 0))
}

/**
 * Badge text for an open focus session: minutes left counted from the start
 * time, "overrun" once the plan is past. An unreadable start time falls back
 * to the plan, as before.
 */
export function focusBadgeLabel(
  startedAt: string,
  plannedMinutes: number,
  now: Date,
  c: (key: string, fallback: string, params?: Record<string, number>) => string = (_k, f) => f,
): string {
  const start = Date.parse(startedAt)
  if (!Number.isFinite(start)) {
    return c('dash.focusBadge.planned', `Focus running · ${plannedMinutes} min`, {
      minutes: plannedMinutes,
    })
  }
  const leftMin = Math.ceil((start + plannedMinutes * 60_000 - now.getTime()) / 60_000)
  if (leftMin <= 0) return c('dash.focusBadge.overrun', 'Focus running · overrun')
  return c('dash.focusBadge.left', `Focus running · ${leftMin} min left`, { minutes: leftMin })
}

export interface ForecastBarData {
  /** a YYYY-MM-DD day, or the literal 'overdue' for the first bar */
  date: string
  count: number
}

/**
 * Bars for the due forecast: an "overdue" bar first when cards are past due
 * (spec 06/DSG-39901), then the next `days` day buckets with `later` dropped.
 */
export function forecastBars(
  overdue: number | undefined,
  forecast: { date: string; count: number }[],
  days = 7,
): ForecastBarData[] {
  const bars: ForecastBarData[] = []
  if (typeof overdue === 'number' && overdue > 0) bars.push({ date: 'overdue', count: overdue })
  for (const f of forecast) {
    if (f.date === 'later') continue
    if (bars.filter((b) => b.date !== 'overdue').length >= days) break
    bars.push(f)
  }
  return bars
}

/** Default daily review target, and the value used when the payload has none (spec 06/DSG-40302). */
export const DEFAULT_REVIEW_TARGET = 20

/** A usable target from the payload: a positive whole number, else the default. */
export function reviewTargetOf(raw: number | null | undefined): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 1
    ? Math.round(raw)
    : DEFAULT_REVIEW_TARGET
}
