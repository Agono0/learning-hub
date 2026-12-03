/**
 * Integrity of stats and goals (STS-003.2 and STS-003.3): the two rules that
 * keep a streak and a league total honest when a session is edited or the user
 * moves between timezones.
 *
 * 1. A session's day comes from the zone it was recorded in, never from the
 *    zone the app is in now, so travelling cannot break a streak by itself.
 * 2. A manual edit is an audit record with the before and after values, and
 *    that session stops counting toward league points.
 */
import { sessionLocalDate, type DateKey } from './stats-rules'

export interface SessionInstant {
  /** ISO timestamp with the offset the session was recorded in. */
  startedAt: string
  endedAt: string
  /** Local date captured at write time, when the record has it. */
  localDate?: string
}

export interface SessionEditAudit {
  sessionId: string
  /** When the edit was made, ISO timestamp. */
  editedAt: string
  before: SessionInstant
  after: SessionInstant
  reason?: string
  /** STS-003.3: an edited session never earns league points. */
  excludedFromLeague: true
  source: 'manual'
}

/** The audit row a manual edit writes (STS-003.3). */
export function manualEditAudit(input: {
  sessionId: string
  editedAt: string
  before: SessionInstant
  after: SessionInstant
  reason?: string
}): SessionEditAudit {
  return {
    sessionId: input.sessionId,
    editedAt: input.editedAt,
    before: { ...input.before },
    after: { ...input.after },
    ...(input.reason ? { reason: input.reason } : {}),
    excludedFromLeague: true,
    source: 'manual',
  }
}

/** True when a session has been edited by hand and so earns no league points. */
export function excludedFromLeague(
  audits: readonly SessionEditAudit[],
  sessionId: string,
): boolean {
  return audits.some((audit) => audit.sessionId === sessionId)
}

/**
 * STS-003.2: the day each session counts toward, read from the zone it was
 * recorded in. A record with no local date and no offset is left out rather
 * than guessed, because guessing is what breaks a streak.
 */
export function recordedDayKeys(
  records: readonly (SessionInstant & { id: string })[],
): { id: string; day: DateKey }[] {
  const days: { id: string; day: DateKey }[] = []
  for (const record of records) {
    const day = sessionLocalDate(record)
    if (day) days.push({ id: record.id, day })
  }
  return days
}

/** Consecutive days ending at `today`, counted from recorded day keys. */
export function streakLength(days: readonly DateKey[], today: DateKey): number {
  const seen = new Set(days)
  let length = 0
  let cursor = today
  while (seen.has(cursor)) {
    length += 1
    const d = new Date(`${cursor}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() - 1)
    cursor = d.toISOString().slice(0, 10)
  }
  return length
}

/** Seconds that count toward league points: everything but the hand-edited sessions. */
export function leagueSeconds(
  sessions: readonly { id: string; seconds: number }[],
  audits: readonly SessionEditAudit[],
): number {
  return sessions.reduce(
    (total, session) => (excludedFromLeague(audits, session.id) ? total : total + session.seconds),
    0,
  )
}
