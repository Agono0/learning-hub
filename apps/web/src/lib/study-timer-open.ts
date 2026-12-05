/**
 * What /study-session/timer shows when a session is already open on the server (page audit #2519).
 *
 * The timer lives in this page's memory only, so a reload loses it while the session row stays open
 * on the server. Before this, a reload put the start form back and a second start left the first
 * session open forever, and the open row appeared in today's list as "0 min" - a finished-looking
 * figure for a session that had not ended.
 *
 * The rule this file keeps: the page never turns time it did not time into study minutes. The
 * wall-clock distance from `startedAt` is not offered as work time, because nobody measured what
 * happened in it.
 */

/** The fields this needs from a session row; the API returns more. */
export interface OpenSessionLike {
  id: string
  startedAt: string
  endedAt: string | null
}

/** The newest session that has not ended, or null when every session in the list is closed. */
export function findOpenSession<T extends OpenSessionLike>(sessions: readonly T[]): T | null {
  let found: T | null = null
  for (const s of sessions) {
    if (s.endedAt) continue
    if (!found || new Date(s.startedAt).getTime() >= new Date(found.startedAt).getTime()) found = s
  }
  return found
}

/** `HH:MM` in the reader's own locale and clock, for naming when an open session started. */
export function startClock(startedAt: string, locale?: string): string {
  const d = new Date(startedAt)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}
