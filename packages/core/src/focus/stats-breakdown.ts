/**
 * Breakdown of focus time by page, tag and course (spec 08 file 02, STS-001.2).
 *
 * Totals come from stored seconds and are rounded once for display, the same
 * rule the period totals follow (AMB-907 rule 5), so a breakdown never sums to
 * a different number than the header it sits under. A session shorter than the
 * minimum is counted in the totals but flagged, never silently dropped.
 */
import { secondsToDisplayMinutes, type DateKey } from './stats-rules'

/** Default minimum for a session to count toward streaks, in minutes. */
export const SHORT_SESSION_MINUTES_DEFAULT = 5

export interface TaggedSession {
  focusedSeconds: number
  localDate: DateKey
  pageId?: string
  courseId?: string
  tags?: readonly string[]
}

export type BreakdownDimension = 'page' | 'tag' | 'course'

export interface BreakdownBucket {
  /** Page id, course id or tag; `none` for a session with nothing to attribute it to. */
  key: string
  seconds: number
  /** Display minutes, rounded once from the bucket's seconds. */
  minutes: number
  sessions: number
  /** Sessions in this bucket shorter than the minimum, shown but flagged. */
  shortSessions: number
}

export interface Breakdown {
  dimension: BreakdownDimension
  buckets: BreakdownBucket[]
  totalSeconds: number
  totalMinutes: number
  /** Seconds contributed by sessions under the minimum. */
  shortSessionSeconds: number
  minimumMinutes: number
}

const NONE = 'none'

/** True when a session is shorter than the minimum and must be flagged. */
export function isShortSession(
  session: TaggedSession,
  minimumMinutes: number = SHORT_SESSION_MINUTES_DEFAULT,
): boolean {
  return session.focusedSeconds < minimumMinutes * 60
}

interface Accumulator {
  seconds: number
  sessions: number
  shortSessions: number
}

function addTo(
  map: Map<string, Accumulator>,
  key: string,
  session: TaggedSession,
  short: boolean,
): void {
  const current = map.get(key) ?? { seconds: 0, sessions: 0, shortSessions: 0 }
  current.seconds += Math.max(0, session.focusedSeconds)
  current.sessions += 1
  if (short) current.shortSessions += 1
  map.set(key, current)
}

/**
 * A session counts in EVERY tag bucket it carries, so tag buckets can add up to
 * more than the total. Page and course buckets are exclusive.
 */
export function breakdown(
  sessions: readonly TaggedSession[],
  dimension: BreakdownDimension,
  minimumMinutes: number = SHORT_SESSION_MINUTES_DEFAULT,
): Breakdown {
  const map = new Map<string, Accumulator>()
  let totalSeconds = 0
  let shortSessionSeconds = 0
  for (const session of sessions) {
    const seconds = Math.max(0, session.focusedSeconds)
    totalSeconds += seconds
    const short = isShortSession(session, minimumMinutes)
    if (short) shortSessionSeconds += seconds
    if (dimension === 'tag') {
      const tags = session.tags && session.tags.length > 0 ? session.tags : [NONE]
      for (const tag of new Set(tags)) addTo(map, tag, session, short)
      continue
    }
    const key = dimension === 'page' ? (session.pageId ?? NONE) : (session.courseId ?? NONE)
    addTo(map, key, session, short)
  }
  const buckets = [...map.entries()]
    .map(([key, acc]) => ({
      key,
      seconds: acc.seconds,
      minutes: secondsToDisplayMinutes(acc.seconds),
      sessions: acc.sessions,
      shortSessions: acc.shortSessions,
    }))
    .sort((a, b) => b.seconds - a.seconds || a.key.localeCompare(b.key))
  return {
    dimension,
    buckets,
    totalSeconds,
    totalMinutes: secondsToDisplayMinutes(totalSeconds),
    shortSessionSeconds,
    minimumMinutes,
  }
}

export function breakdownByPage(
  sessions: readonly TaggedSession[],
  minimumMinutes?: number,
): Breakdown {
  return breakdown(sessions, 'page', minimumMinutes)
}

export function breakdownByCourse(
  sessions: readonly TaggedSession[],
  minimumMinutes?: number,
): Breakdown {
  return breakdown(sessions, 'course', minimumMinutes)
}

export function breakdownByTag(
  sessions: readonly TaggedSession[],
  minimumMinutes?: number,
): Breakdown {
  return breakdown(sessions, 'tag', minimumMinutes)
}
