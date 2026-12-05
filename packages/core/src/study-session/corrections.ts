/**
 * Correcting tracked study time (PLN-133).
 *
 * Pure rules for editing or deleting one session: the reason list, the check
 * on the new times, the overlap rule, the one-day bulk limit and the audit row
 * shape. A correction never touches review logs or card scheduling: time and
 * recall are separate records, and nothing in this module can reach either.
 */

export const STUDY_CORRECTION_REASONS = [
  'forgot-timer',
  'left-running',
  'wrong-session',
  'other',
] as const
export type StudyCorrectionReason = (typeof STUDY_CORRECTION_REASONS)[number]

export const STUDY_NOTE_MAX = 280

/** The part of a session a correction can change or restore. */
export interface TimedSession {
  id: string
  startedAt: string
  /** Null while the session is still open. */
  endedAt: string | null
}

export interface CorrectionInput {
  startedAt?: string
  endedAt?: string
  /** The session is deleted instead of edited. */
  delete?: boolean
  reason: StudyCorrectionReason
  note?: string
}

export type StudyCorrectionError =
  | { code: 'bad-time' }
  | { code: 'end-before-start' }
  | { code: 'in-the-future' }
  | { code: 'note-too-long'; max: number }
  | { code: 'nothing-to-change' }
  | { code: 'overlap'; with: string[] }

/** The audit row kept for every correction (rule 2): original values are never overwritten without a copy. */
export interface AuditShape {
  before: { startedAt: string; endedAt: string | null; minutes: number; deleted: boolean }
  after: { startedAt: string; endedAt: string | null; minutes: number; deleted: boolean }
  reason: StudyCorrectionReason
  note: string
}

const ms = (iso: string) => Date.parse(iso)

/** Whole minutes between two ISO times, at least 0. */
export function minutesBetween(startIso: string, endIso: string): number {
  return Math.max(0, Math.round((ms(endIso) - ms(startIso)) / 60_000))
}

/** Sessions whose time range intersects [start, end), other than `selfId`. Touching ends do not overlap. */
export function findOverlaps(
  others: readonly TimedSession[],
  selfId: string,
  startIso: string,
  endIso: string,
  nowIso: string,
): string[] {
  const s = ms(startIso)
  const e = ms(endIso)
  return others
    .filter((o) => o.id !== selfId)
    .filter((o) => {
      const os = ms(o.startedAt)
      // An open session runs up to now.
      const oe = ms(o.endedAt ?? nowIso)
      return os < e && s < oe
    })
    .map((o) => o.id)
}

/**
 * Validate an edit (not a delete) and compute the new times. Overlap is refused unless the user
 * turned parallel work on (rule 3); the refusal names every session it clashes with.
 */
export function validateSessionEdit(args: {
  session: TimedSession
  others: readonly TimedSession[]
  input: CorrectionInput
  allowParallel: boolean
  nowIso: string
}):
  | { ok: true; startedAt: string; endedAt: string; minutes: number }
  | { ok: false; error: StudyCorrectionError } {
  const { session, others, input, allowParallel, nowIso } = args
  if ((input.note ?? '').length > STUDY_NOTE_MAX)
    return { ok: false, error: { code: 'note-too-long', max: STUDY_NOTE_MAX } }
  const startedAt = input.startedAt ?? session.startedAt
  const endedAt = input.endedAt ?? session.endedAt
  if (!endedAt) return { ok: false, error: { code: 'bad-time' } }
  if (Number.isNaN(ms(startedAt)) || Number.isNaN(ms(endedAt)))
    return { ok: false, error: { code: 'bad-time' } }
  if (ms(endedAt) <= ms(startedAt)) return { ok: false, error: { code: 'end-before-start' } }
  if (ms(endedAt) > ms(nowIso)) return { ok: false, error: { code: 'in-the-future' } }
  if (startedAt === session.startedAt && endedAt === session.endedAt) {
    return { ok: false, error: { code: 'nothing-to-change' } }
  }
  if (!allowParallel) {
    const clash = findOverlaps(others, session.id, startedAt, endedAt, nowIso)
    if (clash.length > 0) return { ok: false, error: { code: 'overlap', with: clash } }
  }
  return { ok: true, startedAt, endedAt, minutes: minutesBetween(startedAt, endedAt) }
}

/** Bulk correction is offered for one calendar day at most (rule 6, proposal). */
export function bulkWithinOneDay(sessions: readonly TimedSession[]): boolean {
  const days = new Set(sessions.map((s) => s.startedAt.slice(0, 10)))
  return days.size <= 1
}

/** Minutes that came from corrections, for the weekly figure beside the total (rule 7, proposal). */
export function correctedMinutes(rows: readonly { corrected: boolean; minutes: number }[]): number {
  return rows.reduce((sum, r) => sum + (r.corrected ? r.minutes : 0), 0)
}
