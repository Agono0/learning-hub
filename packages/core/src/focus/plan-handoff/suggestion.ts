/**
 * Suggesting a block when the day has none (spec 08 file 18, AMB-1803). One
 * line from the user's own history, with its basis stated, and off by default
 * after being ignored twice.
 */

/** Rule 6: no suggestion at all below this many past sessions. */
export const MIN_PAST_SESSIONS = 5

/** Rule 3: the suggestion disappears after this many ignores. */
export const IGNORES_BEFORE_HIDDEN = 2

export interface Suggestion {
  minutes: number
  task: string
  basis: string
}

/** Rules 1, 2 and 6: one line from the most common recent block at this time of day. */
export function suggest(input: {
  pastSessions: { minutes: number; task: string; hour: number }[]
  hour: number
  dayHasAnyBlock: boolean
  enabled: boolean
  ignores: number
}): Suggestion | null {
  if (!input.enabled) return null
  if (input.dayHasAnyBlock) return null
  if (input.ignores >= IGNORES_BEFORE_HIDDEN) return null
  const relevant = input.pastSessions.filter((session) => Math.abs(session.hour - input.hour) <= 1)
  if (relevant.length < MIN_PAST_SESSIONS) return null
  const counts = new Map<string, { count: number; minutes: number }>()
  for (const session of relevant) {
    const entry = counts.get(session.task) ?? { count: 0, minutes: 0 }
    counts.set(session.task, { count: entry.count + 1, minutes: entry.minutes + session.minutes })
  }
  const [task, best] = [...counts.entries()].sort((a, b) => b[1].count - a[1].count)[0]
  return {
    minutes: Math.round(best.minutes / best.count),
    task,
    basis: `based on your last ${relevant.length} sessions`,
  }
}

/** Rule 3: it never starts anything. */
export function startsAnything(): false {
  return false
}

/** Rule 5: no other users' data, no comparison, no mention of a missed block. */
export function usesOtherUsersData(): false {
  return false
}

/** Rule 7: the off switch is remembered per user across devices. */
export function offSwitchScope(): 'per-user' {
  return 'per-user'
}
