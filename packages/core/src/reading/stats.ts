/**
 * Reading statistics (spec 18/23 BMK-006).
 *
 * Twelve weeks, computed on the device from the reader's own sessions: minutes read, pages read and documents
 * finished. There is no comparison with anyone and no way out of this view into a share, so the module has no
 * export path beyond a CSV the reader makes for themselves. The numbers are the same ones the goal card counts,
 * because both are summed from the same session list.
 */
import type { GoalUnit } from './goals'

export const STATS_WEEKS = 12

export interface ReadingSession {
  /** The document, or null once the document is gone and only its counts are kept. */
  sourceId: number | null
  /** ISO timestamp of when the session started. */
  startedAt: string
  seconds: number
  pages: number
  finished: boolean
}

export interface WeekRow {
  /** ISO date of the week's first day. */
  weekStart: string
  minutes: number
  pages: number
  finished: number
}

const DAY_MS = 86_400_000

function startOfWeek(now: Date, weekStartsOn: 0 | 1): number {
  const utc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const day = new Date(utc).getUTCDay()
  const back = (day - weekStartsOn + 7) % 7
  return utc - back * DAY_MS
}

/** Twelve weeks oldest first, with empty weeks kept so the bars do not lie about the shape of the time. */
export function weeklyStats(
  sessions: readonly ReadingSession[],
  opts: { now: Date; weeks?: number; weekStartsOn?: 0 | 1 },
): WeekRow[] {
  const weeks = opts.weeks ?? STATS_WEEKS
  const startsOn = opts.weekStartsOn ?? 1
  const thisWeek = startOfWeek(opts.now, startsOn)
  const rows: WeekRow[] = []
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const start = thisWeek - i * 7 * DAY_MS
    const end = start + 7 * DAY_MS
    let seconds = 0
    let pages = 0
    let finished = 0
    for (const session of sessions) {
      const at = Date.parse(session.startedAt)
      if (!Number.isFinite(at) || at < start || at >= end) continue
      seconds += Math.max(0, session.seconds)
      pages += Math.max(0, session.pages)
      if (session.finished) finished += 1
    }
    rows.push({
      weekStart: new Date(start).toISOString().slice(0, 10),
      minutes: Math.round(seconds / 60),
      pages,
      finished,
    })
  }
  return rows
}

/** The same total the goal card shows, so the two views cannot disagree. */
export function weeklyTotal(rows: readonly WeekRow[], unit: GoalUnit): number {
  const last = rows[rows.length - 1]
  if (last === undefined) return 0
  return unit === 'minutes' ? last.minutes : last.pages
}

export function statsCsv(rows: readonly WeekRow[]): string {
  const lines = ['week,minutes,pages,finished']
  for (const row of rows) {
    lines.push([row.weekStart, row.minutes, row.pages, row.finished].join(','))
  }
  return `${lines.join('\n')}\n`
}

/** Nothing leaves this view but the reader's own CSV. */
export const SHARE_FROM_STATS = false

export function canShareFromStats(): boolean {
  return SHARE_FROM_STATS
}

/**
 * A deleted document leaves its counts in place unless the reader chose to drop them: keeping them means the
 * sessions stay and lose their link, dropping them means the weeks shrink.
 */
export function withoutDocument(
  sessions: readonly ReadingSession[],
  sourceId: number,
  opts: { keepCounts: boolean },
): ReadingSession[] {
  if (opts.keepCounts) {
    return sessions.map((s) => (s.sourceId === sourceId ? { ...s, sourceId: null } : s))
  }
  return sessions.filter((s) => s.sourceId !== sourceId)
}
