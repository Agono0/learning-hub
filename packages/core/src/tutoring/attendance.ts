/**
 * Tutoring session attendance, cancellation, counter-proposals and the weekly cap
 * (spec SOC-403, SOC-408, SOC-402 rules 3, 5 and 7). Pure rules: no I/O, no clock, no money.
 * Attendance comes from real joins, never from a checkbox, and nothing here stores what was said.
 */

/** The room opens this long before the start (SOC-403 rule 2, a proposal in the spec). */
export const JOIN_OPENS_BEFORE_MS = 10 * 60_000
/** The room closes this long after the end. */
export const JOIN_CLOSES_AFTER_MS = 15 * 60_000
/** Joining later than this after the start reads as late rather than on time. */
export const LATE_AFTER_MS = 5 * 60_000
/** A cancellation made at least this long before the start is on time (SOC-408). */
export const CANCEL_NOTICE_MS = 24 * 3_600_000
/** A learner may hold at most this many open requests at once (SOC-402 rule 3). */
export const MAX_OPEN_REQUESTS = 3
/** Two counter-proposals in a row end the request (SOC-402 rule 5). */
export const MAX_COUNTERS = 2
/** A counter-proposal waits this long for an answer before it lapses. */
export const COUNTER_WAIT_MS = 48 * 3_600_000
/** The weekly cap is a count of accepted sessions, from 1 to this many. */
export const MAX_WEEKLY_CAP = 50
export const SESSION_MINUTES = [30, 45, 60] as const

export type Side = 'tutor' | 'learner'
export type JoinVerdict =
  | { ok: true; late: boolean }
  | { ok: false; reason: 'too_early' | 'closed'; opensAt: number; closesAt: number }

export interface JoinWindow {
  opensAt: number
  closesAt: number
}

export function joinWindow(startsAt: number, endsAt: number): JoinWindow {
  return { opensAt: startsAt - JOIN_OPENS_BEFORE_MS, closesAt: endsAt + JOIN_CLOSES_AFTER_MS }
}

/** Whether a join at `now` is accepted, and whether it counts as late. */
export function judgeJoin(startsAt: number, endsAt: number, now: number): JoinVerdict {
  const w = joinWindow(startsAt, endsAt)
  if (now < w.opensAt) return { ok: false, reason: 'too_early', ...w }
  if (now > w.closesAt) return { ok: false, reason: 'closed', ...w }
  return { ok: true, late: now - startsAt > LATE_AFTER_MS }
}

export type Attendance = 'joined' | 'late' | 'absent' | 'pending'

/** One side's attendance from its recorded join. Pending until the room closes. */
export function attendanceOf(
  joinedAt: number | null,
  startsAt: number,
  endsAt: number,
  now: number,
): Attendance {
  if (joinedAt !== null) return joinedAt - startsAt > LATE_AFTER_MS ? 'late' : 'joined'
  return now > joinWindow(startsAt, endsAt).closesAt ? 'absent' : 'pending'
}

export type Outcome =
  'pending' | 'held' | 'cancelled' | 'tutor_no_show' | 'learner_no_show' | 'both_absent'

/** The record of the session as both sides see it (SOC-403 rule 4). A cancellation wins. */
export function outcomeOf(tutor: Attendance, learner: Attendance, cancelled: boolean): Outcome {
  if (cancelled) return 'cancelled'
  if (tutor === 'pending' || learner === 'pending') {
    // One side absent is only final when the other has also resolved; a joined side stays pending.
    return 'pending'
  }
  if (tutor === 'absent' && learner === 'absent') return 'both_absent'
  if (tutor === 'absent') return 'tutor_no_show'
  if (learner === 'absent') return 'learner_no_show'
  return 'held'
}

export type CancelKind = 'on_time' | 'late'

/** A cancellation after the end is refused; before the start it is on time or late by notice. */
export function judgeCancel(
  startsAt: number,
  now: number,
): { ok: true; kind: CancelKind } | { ok: false; reason: 'already_started' } {
  if (now >= startsAt) return { ok: false, reason: 'already_started' }
  return { ok: true, kind: startsAt - now >= CANCEL_NOTICE_MS ? 'on_time' : 'late' }
}

export type CounterVerdict =
  | { ok: true; endsRequest: boolean }
  | { ok: false; reason: 'same_side' | 'bad_time' | 'bad_minutes' | 'limit' }

/**
 * Whether `by` may counter. Sides alternate, so the same side cannot counter twice running, and
 * a third counter is refused: after two in a row the request ends (`endsRequest` on the second).
 */
export function judgeCounter(
  history: readonly { by: Side }[],
  by: Side,
  startsAt: number,
  minutes: number,
  now: number,
): CounterVerdict {
  if (!(SESSION_MINUTES as readonly number[]).includes(minutes)) {
    return { ok: false, reason: 'bad_minutes' }
  }
  if (!Number.isFinite(startsAt) || startsAt <= now) return { ok: false, reason: 'bad_time' }
  if (history.length >= MAX_COUNTERS) return { ok: false, reason: 'limit' }
  const last = history[history.length - 1]
  if (last && last.by === by) return { ok: false, reason: 'same_side' }
  return { ok: true, endsRequest: history.length + 1 >= MAX_COUNTERS }
}

/** Monday 00:00 UTC of the week holding `at`, the week the cap counts over. */
export function weekStartUtc(at: number): number {
  const d = new Date(at)
  const day = (d.getUTCDay() + 6) % 7
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)
}

export const WEEK_MS = 7 * 86_400_000

export function validWeeklyCap(cap: number): boolean {
  return Number.isInteger(cap) && cap >= 1 && cap <= MAX_WEEKLY_CAP
}

/** What a requester sees of the cap: slots left this week, or null when no cap is set. */
export function slotsLeft(cap: number | null, acceptedThisWeek: number): number | null {
  return cap === null ? null : Math.max(0, cap - acceptedThisWeek)
}
