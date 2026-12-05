/**
 * Exam history: a timeline and an activity heatmap over stored sittings
 * (spec 24/31 ARE-282, ARE-283). Pure: the rows, the reader's UTC offset and
 * "now" are all passed in, so a day boundary is testable rather than timed.
 *
 * Day buckets follow the reader's day (`dayKey(date, offsetMinutes)`, the same
 * rule every other handler uses), never the server's.
 */
import { dayKey } from '../streaks'

/** The fields of a stored sitting that history needs. */
export interface ExamHistoryRow {
  id: number
  profileId: number
  status: 'running' | 'submitted' | 'expired'
  startedAt: string
  submittedAt: string | null
  /** Fraction 0..1 of the total, or null when there is no score yet. */
  fraction: number | null
  passed: boolean | null
}

export type ExamEventKind = 'started' | 'submitted' | 'expired'

export interface ExamTimelineEvent {
  kind: ExamEventKind
  attemptId: number
  profileId: number
  /** ISO instant the event happened. */
  at: string
  /** The reader's day, `YYYY-MM-DD`. */
  day: string
  /** The reader's month, `YYYY-MM`, used for the group header. */
  month: string
  fraction: number | null
  passed: boolean | null
}

export interface ExamTimelineMonth {
  month: string
  events: ExamTimelineEvent[]
}

export interface TimelineOptions {
  /** `Date#getTimezoneOffset()` of the reader; 0 is UTC. */
  offsetMinutes?: number
  /** Show only one profile's events. */
  profileId?: number | null
  /** Show only these event kinds; empty or missing shows all. */
  kinds?: readonly ExamEventKind[]
}

function validMs(iso: string | null): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

/** Every event of every sitting, newest first, grouped by the reader's month. */
export function buildExamTimeline(
  rows: readonly ExamHistoryRow[],
  opts: TimelineOptions = {},
): ExamTimelineMonth[] {
  const offset = opts.offsetMinutes ?? 0
  const kinds = opts.kinds && opts.kinds.length > 0 ? new Set(opts.kinds) : null
  const events: ExamTimelineEvent[] = []
  const push = (row: ExamHistoryRow, kind: ExamEventKind, iso: string | null) => {
    const ms = validMs(iso)
    if (ms === null || (kinds && !kinds.has(kind))) return
    const day = dayKey(new Date(ms), offset)
    events.push({
      kind,
      attemptId: row.id,
      profileId: row.profileId,
      at: new Date(ms).toISOString(),
      day,
      month: day.slice(0, 7),
      fraction: kind === 'started' ? null : row.fraction,
      passed: kind === 'started' ? null : row.passed,
    })
  }
  for (const row of rows) {
    if (opts.profileId != null && row.profileId !== opts.profileId) continue
    push(row, 'started', row.startedAt)
    if (row.status === 'submitted') push(row, 'submitted', row.submittedAt)
    if (row.status === 'expired') push(row, 'expired', row.submittedAt)
  }
  // Newest first; a start and its close at the same instant keep the close on top.
  const rank: Record<ExamEventKind, number> = { started: 0, submitted: 1, expired: 1 }
  events.sort(
    (a, b) => b.at.localeCompare(a.at) || rank[b.kind] - rank[a.kind] || b.attemptId - a.attemptId,
  )
  const months: ExamTimelineMonth[] = []
  for (const event of events) {
    const last = months[months.length - 1]
    if (last && last.month === event.month) last.events.push(event)
    else months.push({ month: event.month, events: [event] })
  }
  return months
}

export interface HeatmapCell {
  /** The reader's day, `YYYY-MM-DD`. */
  day: string
  /** Sittings opened that day. */
  count: number
  /** 0 for none, then 1 to 4; the scale is stated in `levels`. */
  level: 0 | 1 | 2 | 3 | 4
  /** 0 = Sunday .. 6 = Saturday, so a grid can place the cell by week start. */
  weekday: number
}

export interface HeatmapOptions {
  offsetMinutes?: number
  /** Instant treated as now. */
  nowMs: number
  /** How many days back, today included. 1 to 366; default 365. */
  days?: number
  /** Exam dates (`YYYY-MM-DD`) to mark on the map. */
  examDays?: readonly string[]
}

export interface ExamHeatmap {
  cells: HeatmapCell[]
  /** Dates in `examDays` inside the window, marked distinctly (ARE-283 rule 2). */
  examDays: string[]
  /** The most sittings on one day in the window. */
  max: number
  /** Upper count bound of each level 1..4, so the scale can be labelled. */
  levels: [number, number, number, number]
  /** The table twin: only days with activity, newest first. */
  table: Array<{ day: string; count: number }>
  total: number
}

function levelOf(count: number, max: number): HeatmapCell['level'] {
  if (count <= 0) return 0
  const share = count / max
  return share <= 0.25 ? 1 : share <= 0.5 ? 2 : share <= 0.75 ? 3 : 4
}

/** Sittings opened per reader-day over a window ending today. */
export function buildExamHeatmap(
  rows: readonly ExamHistoryRow[],
  opts: HeatmapOptions,
): ExamHeatmap {
  const offset = opts.offsetMinutes ?? 0
  const days = Math.min(366, Math.max(1, Math.floor(opts.days ?? 365)))
  const counts = new Map<string, number>()
  for (const row of rows) {
    const ms = validMs(row.startedAt)
    if (ms === null) continue
    const key = dayKey(new Date(ms), offset)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  // Walk back from the reader's today in whole UTC days: the key already carries the offset.
  const todayKey = dayKey(new Date(opts.nowMs), offset)
  const todayUtcMs = Date.parse(`${todayKey}T00:00:00Z`)
  const keys: string[] = []
  for (let i = days - 1; i >= 0; i--) {
    keys.push(new Date(todayUtcMs - i * 86_400_000).toISOString().slice(0, 10))
  }
  const inWindow = new Set(keys)
  let max = 0
  let total = 0
  for (const key of keys) {
    const c = counts.get(key) ?? 0
    total += c
    if (c > max) max = c
  }
  const cells = keys.map((key) => {
    const count = counts.get(key) ?? 0
    return {
      day: key,
      count,
      level: levelOf(count, max),
      weekday: new Date(`${key}T00:00:00Z`).getUTCDay(),
    }
  })
  const bound = (share: number) => Math.max(1, Math.ceil(max * share))
  return {
    cells,
    examDays: [...new Set(opts.examDays ?? [])].filter((d) => inWindow.has(d)).sort(),
    max,
    levels: [bound(0.25), bound(0.5), bound(0.75), max],
    table: cells
      .filter((c) => c.count > 0)
      .map((c) => ({ day: c.day, count: c.count }))
      .reverse(),
    total,
  }
}

/** Weeks of cells, each exactly seven slots, with `null` padding at the ends (RTL grids flip, the data does not). */
export function heatmapWeeks(
  cells: readonly HeatmapCell[],
  weekStartsOn: 0 | 1 | 6 = 0,
): Array<Array<HeatmapCell | null>> {
  const weeks: Array<Array<HeatmapCell | null>> = []
  let week: Array<HeatmapCell | null> = []
  for (const cell of cells) {
    if (week.length === 0) {
      const lead = (cell.weekday - weekStartsOn + 7) % 7
      for (let i = 0; i < lead; i++) week.push(null)
    }
    week.push(cell)
    if (week.length === 7) {
      weeks.push(week)
      week = []
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null)
    weeks.push(week)
  }
  return weeks
}
