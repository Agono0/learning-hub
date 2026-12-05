/**
 * Session history rules (spec 08 file 42, AMB-4000 to 4005). Pure
 * functions shared by the web list, the export and the range delete so
 * the numbers can never differ between them.
 *
 * It is a record, not a scorecard (AMB-4005): no streak, badge, score,
 * goal or comparison exists here, and `HISTORY_JUDGEMENT_WORDS` backs a
 * test that no history string uses a judging word.
 */
import type { FocusSessionRecord } from './session-record'

/** Rows per page (AMB-4001 rule 1). */
export const HISTORY_PAGE_SIZE = 30

/** A range delete never touches more than this many records at once (AMB-4002 rule 6). */
export const MAX_RANGE_DELETE = 500

/**
 * Timer tick slack for "ended early" (AMB-4000 rule 1): a session whose
 * focused time is within this many seconds of the plan counts as completed.
 */
export const COMPLETED_SLACK_SECONDS = 30

/** True when the session stopped before its planned length. Never rounds up (rule 2). */
export function endedEarly(focusedSeconds: number, plannedMinutes: number): boolean {
  return focusedSeconds + COMPLETED_SLACK_SECONDS < plannedMinutes * 60
}

/** The Monday of the week holding a 'YYYY-MM-DD' local date (AMB-4001 rule 2). */
export function weekStartOf(localDate: string): string {
  const d = new Date(`${localDate}T00:00:00Z`)
  const back = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - back)
  return d.toISOString().slice(0, 10)
}

/** Sunday of the same week. */
export function weekEndOf(localDate: string): string {
  const d = new Date(`${weekStartOf(localDate)}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 6)
  return d.toISOString().slice(0, 10)
}

export interface WeeklyTotal {
  /** Focused seconds only, pauses excluded (AMB-4000 rule 2). Rounding is display-only. */
  focusedSeconds: number
  sessions: number
  weekStart: string
  weekEnd: string
}

/**
 * Total for the week holding `today`: exactly the sum of the week's
 * records' focused seconds (AMB-4001 rule 7). An empty week is
 * `sessions: 0`, which the UI shows as an empty line, never a sad zero.
 */
export function weeklyTotal(
  records: Pick<FocusSessionRecord, 'localDate' | 'focusedSeconds'>[],
  today: string,
): WeeklyTotal {
  const weekStart = weekStartOf(today)
  const weekEnd = weekEndOf(today)
  let focusedSeconds = 0
  let sessions = 0
  for (const r of records) {
    if (r.localDate >= weekStart && r.localDate <= weekEnd) {
      focusedSeconds += r.focusedSeconds
      sessions += 1
    }
  }
  return { focusedSeconds, sessions, weekStart, weekEnd }
}

export interface HistoryPage<T> {
  rows: T[]
  page: number
  pageCount: number
  total: number
}

/**
 * Newest first, filtered by scene name when given, 30 per page (AMB-4001
 * rules 1 and 6). The filter is a plain argument: nothing stores it.
 */
export function historyPage<T extends Pick<FocusSessionRecord, 'startedAt' | 'sceneName'>>(
  records: T[],
  opts: { page?: number; scene?: string | null } = {},
): HistoryPage<T> {
  const filtered = records
    .filter((r) => !opts.scene || r.sceneName === opts.scene)
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0))
  const pageCount = Math.max(1, Math.ceil(filtered.length / HISTORY_PAGE_SIZE))
  const page = Math.min(Math.max(1, Math.floor(opts.page ?? 1)), pageCount)
  const start = (page - 1) * HISTORY_PAGE_SIZE
  return {
    rows: filtered.slice(start, start + HISTORY_PAGE_SIZE),
    page,
    pageCount,
    total: filtered.length,
  }
}

/** Distinct scene names present in the records, for the filter (sorted). */
export function sceneOptions(records: Pick<FocusSessionRecord, 'sceneName'>[]): string[] {
  return [...new Set(records.map((r) => r.sceneName).filter((s): s is string => !!s))].sort()
}

/**
 * Validates a range delete (AMB-4002 rules 1 and 6): the caller must
 * state the count it showed the user, and it must match and be within
 * the cap. Returns an error message or null.
 */
export function checkRangeDelete(actualCount: number, statedCount: number): string | null {
  if (!Number.isInteger(statedCount) || statedCount < 0) return 'A count is required.'
  if (actualCount > MAX_RANGE_DELETE) {
    return `A range can delete at most ${MAX_RANGE_DELETE} sessions at a time.`
  }
  if (statedCount !== actualCount) {
    return 'The number of sessions changed. Review the count and confirm again.'
  }
  return null
}

/** Fields the export carries: exactly the record facts, nothing else (AMB-4004 rule 7). */
export const EXPORT_FIELDS = [
  'started_at',
  'ended_at',
  'planned_minutes',
  'focused_seconds',
  'pauses',
  'scene',
  'ended_early',
] as const

/**
 * Plain text table (tab separated) of the records, oldest first, with
 * the time zone stated in the first line (AMB-4004 rules 3 and 5).
 * Produced on the device from data already loaded; nothing is kept.
 */
export function exportHistoryTable(
  records: Pick<
    FocusSessionRecord,
    'startedAt' | 'endedAt' | 'plannedMinutes' | 'focusedSeconds' | 'breaks' | 'sceneName'
  >[],
  timeZone: string,
): string {
  const lines = [`# times are ISO 8601 UTC; local time zone of the device: ${timeZone}`]
  lines.push(EXPORT_FIELDS.join('\t'))
  const sorted = [...records].sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1))
  for (const r of sorted) {
    lines.push(
      [
        r.startedAt,
        r.endedAt,
        r.plannedMinutes,
        r.focusedSeconds,
        r.breaks,
        // Tabs and newlines in a name would break the table shape.
        (r.sceneName ?? '').replace(/[\t\r\n]+/g, ' '),
        endedEarly(r.focusedSeconds, r.plannedMinutes) ? 'yes' : 'no',
      ].join('\t'),
    )
  }
  return lines.join('\n') + '\n'
}

/**
 * Words history copy never uses about a session (AMB-4005 rules 1 and
 * 7). Matched as whole words, case-insensitive; the Arabic entries are
 * the common equivalents.
 */
export const HISTORY_JUDGEMENT_WORDS = [
  'good',
  'bad',
  'productive',
  'unproductive',
  'wasted',
  'failed',
  'failure',
  'great',
  'poor',
  'lazy',
  'streak',
  'goal',
  'score',
  'badge',
  'insight',
  'جيد',
  'سيئ',
  'منتج',
  'فاشل',
  'هدر',
] as const

/** True when the text contains a judgement word. */
export function hasJudgementWord(text: string): boolean {
  const lower = text.toLowerCase()
  return HISTORY_JUDGEMENT_WORDS.some((w) =>
    new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, 'u').test(lower),
  )
}
