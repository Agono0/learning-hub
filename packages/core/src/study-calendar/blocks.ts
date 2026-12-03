/**
 * Timed sessions on the study calendar, and the overlaps between them.
 *
 * The timeline drew every task as a bar sized by its estimate and never asked
 * when the work actually starts. Two tasks due at 10:00 with 90 and 60 minute
 * estimates are two hours of work promised in one hour, and nothing said so.
 * This module turns a task that carries a time into a session with a start and
 * an end, and names the pairs that collide.
 *
 * Four rules:
 * - 1. A session exists only for a task that carries a time of day. A date-only
 *   due has no hour, and inventing one would be a lie in a grid.
 * - 2. A session's length is its estimate. A task with no estimate is a
 *   zero-length point: it can be missed, but it can never overlap anything.
 * - 3. An overlap is a shared minute or more on the same day. Touching end to
 *   start (10:00-11:00 and 11:00-12:00) is not an overlap.
 * - 4. The order is fixed - day, then start, then id - so the same input always
 *   produces the same list.
 * - 5. A task's day is its own due date when it has no time, the study day of its
 *   due instant when it has one, and its deadline when it has neither. A
 *   date-only due is a day the learner picked; re-bucketing it through a zone
 *   would move it to the day before for a night learner.
 */
import { minuteOfStudyDay, studyDayKey } from './days'

/** The task fields a session is built from; a `TaskItem` satisfies this. */
export interface DueTaskLike {
  id: number
  title: string
  /** `YYYY-MM-DD` when `dueWithTime` is false, a full ISO timestamp when true. */
  due: string | null
  dueWithTime: boolean
  estimateMs: number | null
  /** Per-day tracked time in ms, keyed by day key. */
  timeSpentOnDay?: Record<string, number>
  /** Hard deadline day key, used when the task has no due value (rule 5). */
  deadline?: string | null
}

/** One task's work placed on a day at a time. Minutes count from the study day start. */
export interface TimedSession {
  /** Stable id for a keyed list: `task-<id>`. */
  id: string
  taskId: number
  title: string
  day: string
  startMinute: number
  endMinute: number
  /** Length in minutes; 0 when the task carries no estimate. */
  minutes: number
  /** Minutes tracked on this session's own day. */
  trackedMinutes: number
}

/** Two sessions on one day whose minutes collide. */
export interface SessionOverlap {
  day: string
  /** Id of the session that starts first (rule 4). */
  a: string
  b: string
  /** Shared minutes, at least 1 (rule 3). */
  minutes: number
}

/**
 * The day a task sits on (rule 5), or null when it has no day at all or its due
 * value cannot be read.
 */
export function taskDayKey(
  task: DueTaskLike,
  zone: string,
  dayStartHour = 0,
): string | null {
  if (task.due === null) return task.deadline ?? null
  if (!task.dueWithTime) return task.due.slice(0, 10)
  const at = new Date(task.due)
  if (Number.isNaN(at.getTime())) return null
  return studyDayKey(at, zone, dayStartHour)
}

function minutesOf(ms: number | null | undefined): number {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return 0
  return Math.round(ms / 60_000)
}

/**
 * The session a task describes, or null when it carries no usable time (rule 1).
 * A `due` value that does not parse as an instant is refused rather than read as
 * midnight: a task whose time is unreadable is not a task due at 00:00.
 */
export function sessionFromTask(
  task: DueTaskLike,
  zone: string,
  dayStartHour = 0,
): TimedSession | null {
  if (!task.dueWithTime || !task.due) return null
  const at = new Date(task.due)
  if (Number.isNaN(at.getTime())) return null
  const day = studyDayKey(at, zone, dayStartHour)
  const startMinute = minuteOfStudyDay(at, zone, dayStartHour)
  const minutes = minutesOf(task.estimateMs) // rule 2
  return {
    id: `task-${task.id}`,
    taskId: task.id,
    title: task.title,
    day,
    startMinute,
    endMinute: startMinute + minutes,
    minutes,
    trackedMinutes: minutesOf(task.timeSpentOnDay?.[day]),
  }
}

/** Every timed session among `tasks`, in the fixed order of rule 4. */
export function sessionsFromTasks(
  tasks: readonly DueTaskLike[],
  zone: string,
  dayStartHour = 0,
): TimedSession[] {
  const out: TimedSession[] = []
  for (const task of tasks) {
    const session = sessionFromTask(task, zone, dayStartHour)
    if (session) out.push(session)
  }
  return out.sort(compareSessions)
}

/** Rule 4: day, then start, then id, so the order never depends on input order. */
export function compareSessions(a: TimedSession, b: TimedSession): number {
  if (a.day !== b.day) return a.day < b.day ? -1 : 1
  if (a.startMinute !== b.startMinute) return a.startMinute - b.startMinute
  return a.id.localeCompare(b.id)
}

/** The pairs of sessions that share a minute (rule 3), in the fixed order of rule 4. */
export function findOverlaps(sessions: readonly TimedSession[]): SessionOverlap[] {
  const ordered = [...sessions].sort(compareSessions)
  const out: SessionOverlap[] = []
  for (let i = 0; i < ordered.length; i++) {
    const a = ordered[i]!
    if (a.minutes <= 0) continue
    for (let j = i + 1; j < ordered.length; j++) {
      const b = ordered[j]!
      if (b.minutes <= 0) continue
      if (b.day !== a.day) continue
      // Ordered by start, so a later pair cannot overlap once b starts after a ends.
      if (b.startMinute >= a.endMinute) break
      const shared = Math.min(a.endMinute, b.endMinute) - Math.max(a.startMinute, b.startMinute)
      if (shared > 0) out.push({ day: a.day, a: a.id, b: b.id, minutes: shared })
    }
  }
  return out
}

/** Minutes of the day already promised to timed sessions, overlaps counted once each. */
export function bookedMinutes(sessions: readonly TimedSession[]): number {
  const byDay = new Map<string, TimedSession[]>()
  for (const s of sessions) {
    if (s.minutes <= 0) continue
    const list = byDay.get(s.day) ?? []
    list.push(s)
    byDay.set(s.day, list)
  }
  let total = 0
  for (const list of byDay.values()) {
    const spans = [...list].sort((a, b) => a.startMinute - b.startMinute)
    let cursor = -1
    for (const s of spans) {
      const from = Math.max(s.startMinute, cursor)
      if (s.endMinute > from) total += s.endMinute - from
      cursor = Math.max(cursor, s.endMinute)
    }
  }
  return total
}
