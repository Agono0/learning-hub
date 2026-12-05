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
  /**
   * How many past sessions the basis counts. The screen says the basis in its own words from this
   * number (`focus.plan.suggestion.basis`), so the sentence above is never drawn in English inside
   * an Arabic screen.
   */
  basisCount: number
}

/** One past session, as `/api/sessions` returns it. */
export interface PastSessionRow {
  startedAt: string
  plannedMinutes: number
  taskLabel?: string | null
}

/**
 * Rule 2: the history the suggestion reads, from the records the screen already has. The hour comes
 * from when the session actually started, on the device's own clock, so "at this hour" means the
 * hour the person was studying and not the hour they finished.
 */
export function pastSessionsFrom(
  rows: readonly PastSessionRow[],
  hourOf: (iso: string) => number = (iso) => new Date(iso).getHours(),
): { minutes: number; task: string; hour: number }[] {
  return rows.flatMap((row) => {
    const task = typeof row.taskLabel === 'string' ? row.taskLabel.trim() : ''
    if (task.length === 0 || !(row.plannedMinutes > 0)) return []
    return [{ minutes: row.plannedMinutes, task, hour: hourOf(row.startedAt) }]
  })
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
    basisCount: relevant.length,
  }
}

/**
 * Rule 4: accepting fills the start screen with the suggested task and length, and starts nothing.
 * The person still reads it and presses the summary's one start control themselves.
 */
export function accept(suggestion: Suggestion): { minutes: number; task: string } {
  return { minutes: suggestion.minutes, task: suggestion.task }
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

/** What the screen remembers about the suggestion: the switch and how many times it was ignored. */
export interface SuggestionState {
  enabled: boolean
  ignores: number
}

/**
 * The one key the switch and the counter live under, named for the person whose plan it is, so a
 * second account on the same device starts with its own switch and its own count (rule 7).
 */
export function suggestionStateKey(userScope: string): string {
  return `lh.focus.plan.suggestion.${userScope}`
}

/** Reads that key back. A missing, unreadable or out-of-range value is the declared default. */
export function readSuggestionState(raw: string | null): SuggestionState {
  if (!raw) return { enabled: true, ignores: 0 }
  try {
    const parsed = JSON.parse(raw) as { enabled?: unknown; ignores?: unknown }
    const ignores =
      typeof parsed.ignores === 'number' && Number.isFinite(parsed.ignores)
        ? Math.max(0, Math.min(IGNORES_BEFORE_HIDDEN, Math.trunc(parsed.ignores)))
        : 0
    return { enabled: parsed.enabled !== false, ignores }
  } catch {
    return { enabled: true, ignores: 0 }
  }
}

/** Rule 3: one more ignore, counted no further than the point it hides. */
export function afterIgnore(state: SuggestionState): SuggestionState {
  return { enabled: state.enabled, ignores: Math.min(IGNORES_BEFORE_HIDDEN, state.ignores + 1) }
}

/**
 * The switch. Turning it back on clears the count, because "show me this again" is a fresh start;
 * turning it off keeps the count, so turning it back on later does not hand back an ignored line.
 */
export function afterEnabled(state: SuggestionState, enabled: boolean): SuggestionState {
  return enabled ? { enabled: true, ignores: 0 } : { enabled: false, ignores: state.ignores }
}
