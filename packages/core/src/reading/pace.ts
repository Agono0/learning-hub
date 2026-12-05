/**
 * Reading time estimates (spec 18/30 PRG-002).
 *
 * The estimate uses the reader's own pace, computed from their past sessions, and says so. With no sessions yet it
 * falls back to a default and labels it as a default, because an unlabeled guess presented as "your pace" is a lie
 * the reader cannot check. Pace is computed locally and never leaves the device. Estimates are hidden when the
 * reader turns them off, and never shown in an exam, where the clock is not a reading aid.
 */

/** Words per minute used before the reader has any sessions of their own. */
export const DEFAULT_WPM = 220

/** Sessions needed before the reader's own pace replaces the default. */
export const MIN_SESSIONS = 3

/** A session shorter than this is a glance, not reading, and would poison the average. */
export const MIN_SESSION_SECONDS = 30

export interface ReadingSession {
  words: number
  seconds: number
}

export interface Pace {
  wpm: number
  source: 'own' | 'default'
}

export function paceFrom(sessions: readonly ReadingSession[]): Pace {
  const usable = sessions.filter(
    (session) => session.seconds >= MIN_SESSION_SECONDS && session.words > 0,
  )
  if (usable.length < MIN_SESSIONS) return { wpm: DEFAULT_WPM, source: 'default' }
  const words = usable.reduce((sum, s) => sum + s.words, 0)
  const seconds = usable.reduce((sum, s) => sum + s.seconds, 0)
  if (seconds === 0) return { wpm: DEFAULT_WPM, source: 'default' }
  return { wpm: Math.round((words / seconds) * 60), source: 'own' }
}

export interface EstimateOptions {
  /** The reader's setting; off means no estimate is shown at all. */
  enabled?: boolean
  /** Exams never show an estimate, whatever the setting says. */
  exam?: boolean
}

export interface TimeEstimate {
  minutes: number
  source: 'own' | 'default'
  /** The label key, which says default when the number is a default. */
  labelKey: string
}

export function estimate(
  remainingWords: number,
  sessions: readonly ReadingSession[],
  opts: EstimateOptions = {},
): TimeEstimate | null {
  if (opts.enabled === false) return null
  if (opts.exam === true) return null
  if (!Number.isFinite(remainingWords) || remainingWords <= 0) return null
  const pace = paceFrom(sessions)
  return {
    minutes: Math.max(1, Math.round(remainingWords / pace.wpm)),
    source: pace.source,
    labelKey: pace.source === 'default' ? 'l6.pace.default' : 'l6.pace.own',
  }
}

/** The next session refines the pace, so the estimate after it uses the new number rather than the old one. */
export function addSession(
  sessions: readonly ReadingSession[],
  session: ReadingSession,
): ReadingSession[] {
  if (session.seconds < MIN_SESSION_SECONDS || session.words <= 0) return [...sessions]
  return [...sessions, session]
}
