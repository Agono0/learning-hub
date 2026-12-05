/**
 * Metrics (S3-30) — per-day records, aggregates, hand-rolled line-chart
 * geometry, and the weeks-aligned activity heatmap (S3-89).
 *
 * One record shape ({ day: 'YYYY-MM-DD', value }) covers every daily series
 * — tracked minutes (from time logs), review counts (from revlog), counters
 * — so the charts are series-agnostic and S3-19's metrics handler can feed
 * additional series without new geometry.
 *
 * Pure module: no I/O, no clock reads — `today` is always a parameter. The
 * geometry outputs are NORMALIZED COORDINATES for viewBox-space SVG (the
 * analytics-page pattern), so the page renders charts without a chart lib.
 */
import { z } from 'zod'

// ── Records ─────────────────────────────────────────────────────────────────

/** One per-day metric record. */
export const metricDaySchema = z.object({
  /** `YYYY-MM-DD` calendar day. */
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  /** Non-negative daily value (ms, counts, minutes — the series decides). */
  value: z.number().nonnegative(),
})
export type MetricDay = z.infer<typeof metricDaySchema>

/**
 * Fold session rows into per-day records (the /api/tasks-time shape: one
 * row per tracked session). Sums `sessionMs` per `day`, sorted ascending —
 * the canonical MetricDay[] the charts consume.
 */
export function metricDaysFromSessions(
  rows: Array<{ day: string; sessionMs: number }>,
): MetricDay[] {
  const byDay = new Map<string, number>()
  for (const row of rows) {
    const day = row.day.slice(0, 10)
    byDay.set(day, (byDay.get(day) ?? 0) + Math.max(0, row.sessionMs))
  }
  return [...byDay.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([day, value]) => ({ day, value }))
}

// ── Aggregates ──────────────────────────────────────────────────────────────

/** Summary statistics over a per-day series. */
export interface MetricAggregate {
  /** Sum of all values (ms for time series). */
  total: number
  /** Days with value > 0. */
  activeDays: number
  /** `total / activeDays`; 0 when no active day. */
  avgPerActiveDay: number
  /** The busiest day, or null for an empty series. */
  maxDay: MetricDay | null
  /** Consecutive active days ending at the series' last active day. */
  currentStreak: number
  /** Best consecutive-active-days run anywhere in the series. */
  longestStreak: number
}

/**
 * Aggregate a per-day series. Days need not be contiguous — streak math
 * walks CALENDAR days (a gap of ≥1 inactive day breaks a streak), sorting
 * internally, so sparse series still produce honest streaks.
 */
export function aggregateMetricDays(days: MetricDay[]): MetricAggregate {
  const sorted = [...days]
    .map((d) => metricDaySchema.parse(d))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  const active = sorted.filter((d) => d.value > 0)
  const total = sorted.reduce((sum, d) => sum + d.value, 0)
  const maxDay =
    active.length > 0 ? active.reduce((best, d) => (d.value > best.value ? d : best)) : null

  // Consecutive active calendar days (dayKey + 1 step, computed via UTC).
  const dayPlus = (day: string, n: number): string => {
    const [y, m, d] = day.split('-').map(Number)
    const next = new Date(Date.UTC(y, m - 1, d + n))
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`
  }
  const activeSet = new Set(active.map((d) => d.day))
  let longest = 0
  for (const d of active) {
    const prev = dayPlus(d.day, -1)
    if (activeSet.has(prev)) continue // not a run start
    let run = 1
    let cursor = d.day
    while (activeSet.has(dayPlus(cursor, 1))) {
      cursor = dayPlus(cursor, 1)
      run += 1
    }
    longest = Math.max(longest, run)
  }
  let current = 0
  if (active.length > 0) {
    const last = active[active.length - 1].day
    current = 1
    let cursor = last
    while (activeSet.has(dayPlus(cursor, -1))) {
      cursor = dayPlus(cursor, -1)
      current += 1
    }
  }

  return {
    total,
    activeDays: active.length,
    avgPerActiveDay: active.length > 0 ? total / active.length : 0,
    maxDay,
    currentStreak: current,
    longestStreak: longest,
  }
}

// ── Line chart geometry ─────────────────────────────────────────────────────

/** A point in viewBox space for the hand-rolled SVG polyline. */
export interface LinePoint {
  x: number
  y: number
  day: string
  value: number
}

/**
 * Map a per-day series onto an SVG polyline's coordinates.
 *
 * x: index-ordered across the padded width (index, NOT calendar distance —
 * a 30-day window with 3 active days still spreads its points, and gaps
 * read as spacing, not fake zeros). y: value scaled against the series max
 * with the baseline at the bottom (height - padY); all-zero series sit on
 * the baseline. Sorted internally by day; returns [] for an empty series.
 */
export function buildLinePoints(
  days: MetricDay[],
  opts: { width: number; height: number; padX?: number; padY?: number },
): LinePoint[] {
  const sorted = [...days]
    .map((d) => metricDaySchema.parse(d))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  if (sorted.length === 0) return []
  const padX = opts.padX ?? 8
  const padY = opts.padY ?? 8
  const innerW = Math.max(1, opts.width - padX * 2)
  const innerH = Math.max(1, opts.height - padY * 2)
  const max = Math.max(...sorted.map((d) => d.value))
  const span = sorted.length === 1 ? 1 : sorted.length - 1
  return sorted.map((d, i) => ({
    x: padX + (i / span) * innerW,
    y: max === 0 ? opts.height - padY : opts.height - padY - (d.value / max) * innerH,
    day: d.day,
    value: d.value,
  }))
}

// ── Activity heatmap (S3-89) ────────────────────────────────────────────────

/** Intensity levels 0 (none) … 4 (peak) — one shade per level in the UI. */
export const HEATMAP_LEVELS = 4 as const

/** One heatmap cell: the day it represents and where it sits in the grid. */
export interface HeatmapCell {
  /** `YYYY-MM-DD`. */
  day: string
  value: number
  /** 0 = no activity, 1..4 = quartile of the window's max. */
  level: 0 | 1 | 2 | 3 | 4
  /** Week column (0 = oldest week). */
  column: number
  /** Weekday row, Monday = 0 … Sunday = 6. */
  row: number
}

/** The heatmap grid: cells + layout facts the SVG needs. */
export interface ActivityHeatmap {
  cells: HeatmapCell[]
  /** Number of week columns actually rendered (≤ the requested weeks). */
  columns: number
  /** Window max (0 for an empty window). */
  max: number
}

/** Monday-based weekday index of a day key (JS Sunday=0 → Monday=0). */
function mondayIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
}

/** `day ± n` as a day key (UTC calendar arithmetic). */
function dayShift(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const next = new Date(Date.UTC(y, m - 1, d + n))
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`
}

/**
 * Build a GitHub-style activity heatmap ending at `today`'s week
 * (Monday-aligned, today INCLUDED, no future cells) covering `weeks` weeks.
 *
 * Levels: 0 for zero values, else `ceil(value / max * HEATMAP_LEVELS)`
 * clamped to 1..4 — quartiles of the WINDOW max, so the shape stays honest
 * across sparse and dense windows. Values outside the window are ignored
 * (the caller chooses the window; the page shows what it asked for).
 * Total: never throws on junk days (invalid keys are skipped).
 */
export function buildActivityHeatmap(
  days: MetricDay[],
  weeks: number,
  today: string,
): ActivityHeatmap {
  const cleanWeeks = Math.max(1, Math.floor(weeks))
  const start = dayShift(today, -mondayIndex(today) - (cleanWeeks - 1) * 7)
  const byDay = new Map<string, number>()
  for (const d of days) {
    const parsed = metricDaySchema.safeParse(d)
    if (parsed.success) byDay.set(parsed.data.day, Math.max(0, parsed.data.value))
  }
  const cells: HeatmapCell[] = []
  let max = 0
  for (let i = 0; ; i++) {
    const day = dayShift(start, i)
    if (day > today) break
    const value = byDay.get(day) ?? 0
    if (value > max) max = value
    cells.push({
      day,
      value,
      level: 0,
      column: Math.floor(i / 7),
      row: mondayIndex(day),
    })
    if (i > cleanWeeks * 7 + 7) break // safety valve; today's rule exits first
  }
  for (const cell of cells) {
    cell.level =
      cell.value === 0 || max === 0
        ? 0
        : (Math.min(HEATMAP_LEVELS, Math.max(1, Math.ceil((cell.value / max) * HEATMAP_LEVELS))) as
            1 | 2 | 3 | 4)
  }
  return { cells, columns: cleanWeeks, max }
}

// ── Review heatmap: year / month / week (RH-001) ────────────────────────────
//
// The one-cell-per-day graph, with the three windows a learner asks for. The
// GitHub contribution graph is the reference for all three: weeks are columns,
// weekdays are rows, a year is 53 columns, and a shade means "how much was
// reviewed that day" relative to the window's own busiest day. `buildActivityHeatmap`
// above stays the fixed-30-day strip the metrics page already draws; this builder
// is the range-aware one the analytics heatmap renders.

/** The three ranges the review heatmap offers. */
export const REVIEW_HEATMAP_RANGES = ['year', 'month', 'week'] as const
export const reviewHeatmapRangeSchema = z.enum(REVIEW_HEATMAP_RANGES)
export type ReviewHeatmapRange = (typeof REVIEW_HEATMAP_RANGES)[number]

/** Week columns in a year grid — the GitHub contribution graph's shape. */
export const REVIEW_HEATMAP_YEAR_WEEKS = 53

/** An inclusive day window: what the grid draws and what the query reads. */
export interface ReviewHeatmapWindow {
  /** First day in the window (`YYYY-MM-DD`). */
  from: string
  /** Last day in the window (`YYYY-MM-DD`). */
  to: string
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/**
 * The inclusive day window one range covers, anchored on `today`.
 *
 * - `year`: 53 Monday-aligned week columns ending in today's week (the tail of
 *   the last column runs past today and is drawn as a placeholder, not activity).
 * - `month`: the whole calendar month `today` falls in, first day to last.
 * - `week`: today's Monday-to-Sunday week.
 *
 * Pure calendar arithmetic in UTC: no clock read, no locale, no I/O — the
 * handler and the page call it with the same `today` and get the same window,
 * which is why the query can be range-parameterized instead of fetching
 * everything and filtering in the browser.
 */
export function reviewHeatmapWindow(range: ReviewHeatmapRange, today: string): ReviewHeatmapWindow {
  const anchor = metricDaySchema.parse({ day: today, value: 0 }).day
  if (range === 'year') {
    const from = dayShift(anchor, -mondayIndex(anchor) - (REVIEW_HEATMAP_YEAR_WEEKS - 1) * 7)
    return { from, to: dayShift(from, REVIEW_HEATMAP_YEAR_WEEKS * 7 - 1) }
  }
  if (range === 'month') {
    const [y, m] = anchor.split('-').map(Number) as [number, number, number]
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate()
    return { from: `${y}-${pad2(m)}-01`, to: `${y}-${pad2(m)}-${pad2(lastDay)}` }
  }
  const from = dayShift(anchor, -mondayIndex(anchor))
  return { from, to: dayShift(from, 6) }
}

/** One day cell: the day, its count, its shade, and where it sits. */
export interface ReviewHeatmapCell {
  /** `YYYY-MM-DD`. */
  day: string
  value: number
  /** 0 = no activity, 1..4 = quartile of the window's busiest day. */
  level: 0 | 1 | 2 | 3 | 4
  /**
   * The day is after `today` (the rest of the current week or month). Drawn as a
   * placeholder: it carries no count and no shade, so a grid never claims a
   * review that has not happened.
   */
  future: boolean
  /** Weekday row, Monday = 0 … Sunday = 6. */
  row: number
  /** Week column inside the range (0 = the range's first week). */
  column: number
}

/** A month's first column in the year grid — the label the axis prints. */
export interface ReviewHeatmapMonthMark {
  /** Grid column the month starts in (0-based, oldest first). */
  column: number
  /** 1..12. */
  month: number
  year: number
}

/** 53 columns × 7 rows: weeks across, weekdays down. */
export interface ReviewHeatmapYearGrid {
  range: 'year'
  cells: ReviewHeatmapCell[]
  columns: number
  /** Busiest day's count in the window (0 when nothing was reviewed). */
  max: number
  /** One mark per month that starts inside the grid, oldest first. */
  monthStarts: ReviewHeatmapMonthMark[]
}

/** A calendar month: the same grid shape, read as a calendar. */
export interface ReviewHeatmapMonthGrid {
  range: 'month'
  cells: ReviewHeatmapCell[]
  /** Week columns the month needs (4..6). */
  columns: number
  max: number
  /** Empty slots before the 1st (0..6, Monday-based). */
  leadingBlanks: number
  /** 1..12. */
  month: number
  year: number
}

/** Seven cells, Monday to Sunday — the only range wide enough to print counts. */
export interface ReviewHeatmapWeekGrid {
  range: 'week'
  cells: ReviewHeatmapCell[]
  max: number
}

export type ReviewHeatmapGrid =
  ReviewHeatmapYearGrid | ReviewHeatmapMonthGrid | ReviewHeatmapWeekGrid

/** Shade a value against the window max (0 stays 0; everything else is a 1..4 quartile). */
function shade(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0 || max <= 0) return 0
  return Math.min(HEATMAP_LEVELS, Math.max(1, Math.ceil((value / max) * HEATMAP_LEVELS))) as
    1 | 2 | 3 | 4
}

/**
 * Build the review heatmap for one range, ending at `today`.
 *
 * Counts come from `days` and nowhere else: a day with no entry is 0, and a
 * day outside the window is ignored, so an empty history renders empty cells
 * instead of a plausible-looking shape. Levels are quartiles of the window's
 * own busiest day, which keeps sparse and dense windows both readable.
 */
export function buildReviewHeatmap(
  days: MetricDay[],
  range: ReviewHeatmapRange,
  today: string,
): ReviewHeatmapGrid {
  const window = reviewHeatmapWindow(range, today)
  const byDay = new Map<string, number>()
  for (const entry of days) {
    const parsed = metricDaySchema.safeParse(entry)
    if (!parsed.success) continue
    const { day, value } = parsed.data
    if (day < window.from || day > window.to) continue
    byDay.set(day, Math.max(0, value))
  }
  const countOf = (day: string): number => (day > today ? 0 : (byDay.get(day) ?? 0))

  if (range === 'week') {
    const cells: ReviewHeatmapCell[] = []
    for (let i = 0; i < 7; i++) {
      const day = dayShift(window.from, i)
      cells.push({ day, value: countOf(day), level: 0, future: day > today, row: i, column: i })
    }
    const max = Math.max(0, ...cells.map((c) => c.value))
    for (const cell of cells) cell.level = shade(cell.value, max)
    return { range: 'week', cells, max }
  }

  if (range === 'month') {
    const [year, month] = today.split('-').map(Number) as [number, number, number]
    const leadingBlanks = mondayIndex(`${year}-${pad2(month)}-01`)
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
    const cells: ReviewHeatmapCell[] = []
    for (let d = 1; d <= daysInMonth; d++) {
      const day = `${year}-${pad2(month)}-${pad2(d)}`
      const slot = leadingBlanks + d - 1
      cells.push({
        day,
        value: countOf(day),
        level: 0,
        future: day > today,
        row: slot % 7,
        column: Math.floor(slot / 7),
      })
    }
    const max = Math.max(0, ...cells.map((c) => c.value))
    for (const cell of cells) cell.level = shade(cell.value, max)
    const columns = Math.max(1, Math.ceil((leadingBlanks + daysInMonth) / 7))
    return { range: 'month', cells, columns, max, leadingBlanks, month, year }
  }

  const cells: ReviewHeatmapCell[] = []
  for (let i = 0; i < REVIEW_HEATMAP_YEAR_WEEKS * 7; i++) {
    const day = dayShift(window.from, i)
    cells.push({
      day,
      value: countOf(day),
      level: 0,
      future: day > today,
      row: mondayIndex(day),
      column: Math.floor(i / 7),
    })
  }
  const max = Math.max(0, ...cells.map((c) => c.value))
  for (const cell of cells) cell.level = shade(cell.value, max)
  // One label per month, on the column that holds its first day — the month a
  // column starts in can belong to the week before it (December 2026 starts on a
  // Tuesday, in the column whose Monday is 30 November), so the month's own 1st
  // decides its column, never the column's Monday.
  const dayOffset = (day: string): number =>
    Math.round(
      (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${window.from}T00:00:00Z`)) / 86_400_000,
    )
  const monthStarts: ReviewHeatmapMonthMark[] = []
  const [startYear, startMonth] = window.from.split('-').map(Number) as [number, number, number]
  let year = startYear
  let month = startMonth
  for (;;) {
    const firstOfMonth = `${year}-${pad2(month)}-01`
    if (firstOfMonth > window.to) break
    const firstDay = firstOfMonth < window.from ? window.from : firstOfMonth
    const column = Math.floor(dayOffset(firstDay) / 7)
    if (column >= 0 && column < REVIEW_HEATMAP_YEAR_WEEKS) {
      monthStarts.push({ column, month, year })
    }
    if (month === 12) {
      year += 1
      month = 1
    } else {
      month += 1
    }
  }
  return { range: 'year', cells, columns: REVIEW_HEATMAP_YEAR_WEEKS, max, monthStarts }
}
