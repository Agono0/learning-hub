/**
 * Tutoring attendance, cancellations, counter-proposals and the weekly cap (spec SOC-403, SOC-408,
 * SOC-402). Rules live in `@learning-hub/core/tutoring`; this file reads and writes
 * `tutor_session_joins`, `tutor_session_cancellations`, `tutor_request_counters` and
 * `tutor_weekly_caps`. Attendance is the join the room recorded, never a checkbox. There is no
 * price, fee or refund anywhere, and nothing here keeps what was said in the session.
 */
import { and, asc, eq, gte, lt } from 'drizzle-orm'
import {
  COUNTER_WAIT_MS,
  JOIN_CLOSES_AFTER_MS,
  NO_SHOW_WINDOW_MS,
  judgeRequestPause,
  type RequestPause,
  MAX_OPEN_REQUESTS,
  WEEK_MS,
  attendanceOf,
  judgeCancel,
  judgeCounter,
  judgeJoin,
  outcomeOf,
  requestExpired,
  slotsLeft,
  validWeeklyCap,
  weekStartUtc,
  type Attendance,
  type CancelKind,
  type Outcome,
  type Side,
} from '@learning-hub/core/tutoring'
import { getDb, type LearningHubDB } from '../client'
import {
  tutorRequestCounters,
  tutorRequests,
  tutorSessionCancellations,
  tutorSessionJoins,
  tutorSessions,
  tutorWeeklyCaps,
} from '../schema'
import { withTransaction } from '../transaction'

export type AttendanceError =
  | { code: 'not_found' }
  | { code: 'not_party' }
  | { code: 'cancelled' }
  | { code: 'too_early'; opensAt: number; closesAt: number }
  | { code: 'closed'; opensAt: number; closesAt: number }
  | { code: 'already_started' }
  | { code: 'already_cancelled' }

export interface AttendanceView {
  sessionId: string
  role: Side
  startsAt: number
  endsAt: number
  /** Your own attendance and the other side's, from recorded joins only. */
  mine: Attendance
  theirs: Attendance
  outcome: Outcome
  cancelled: { by: Side; kind: CancelKind; at: number } | null
}

function sideOf(row: { tutor: string; learner: string }, alias: string): Side | null {
  if (row.tutor === alias) return 'tutor'
  if (row.learner === alias) return 'learner'
  return null
}

/** The session as `alias` sees its attendance, or null when it is not theirs. */
export function attendanceView(
  sessionId: string,
  alias: string,
  now: number,
  database?: LearningHubDB,
): AttendanceView | null {
  const db = database ?? getDb()
  const row = db.select().from(tutorSessions).where(eq(tutorSessions.id, sessionId)).get()
  if (!row) return null
  const role = sideOf(row, alias)
  if (!role) return null
  const joins = db
    .select()
    .from(tutorSessionJoins)
    .where(eq(tutorSessionJoins.sessionId, sessionId))
    .all()
  const joinedAt = (s: Side) => joins.find((j) => j.side === s)?.joinedAt ?? null
  const tutor = attendanceOf(joinedAt('tutor'), row.startsAt, row.endsAt, now)
  const learner = attendanceOf(joinedAt('learner'), row.startsAt, row.endsAt, now)
  const cancel = db
    .select()
    .from(tutorSessionCancellations)
    .where(eq(tutorSessionCancellations.sessionId, sessionId))
    .get()
  return {
    sessionId,
    role,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    mine: role === 'tutor' ? tutor : learner,
    theirs: role === 'tutor' ? learner : tutor,
    outcome: outcomeOf(tutor, learner, cancel !== undefined),
    cancelled: cancel ? { by: cancel.side, kind: cancel.kind, at: cancel.at } : null,
  }
}

/** Records the caller's join when the room is open. Joining twice keeps the first time. */
export function joinSessionRoom(
  sessionId: string,
  alias: string,
  now: number,
  database?: LearningHubDB,
): { ok: true; late: boolean } | { ok: false; error: AttendanceError } {
  const db = database ?? getDb()
  const row = db.select().from(tutorSessions).where(eq(tutorSessions.id, sessionId)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const side = sideOf(row, alias)
  if (!side) return { ok: false, error: { code: 'not_party' } }
  const cancelled = db
    .select({ id: tutorSessionCancellations.sessionId })
    .from(tutorSessionCancellations)
    .where(eq(tutorSessionCancellations.sessionId, sessionId))
    .get()
  if (cancelled) return { ok: false, error: { code: 'cancelled' } }
  const verdict = judgeJoin(row.startsAt, row.endsAt, now)
  if (!verdict.ok) {
    return {
      ok: false,
      error: { code: verdict.reason, opensAt: verdict.opensAt, closesAt: verdict.closesAt },
    }
  }
  db.insert(tutorSessionJoins)
    .values({ sessionId, side, joinedAt: now })
    .onConflictDoNothing()
    .run()
  return { ok: true, late: verdict.late }
}

/** Either side cancels before the start; the record says on time or late and nothing else. */
export function cancelSessionBooking(
  sessionId: string,
  alias: string,
  now: number,
  database?: LearningHubDB,
): { ok: true; kind: CancelKind } | { ok: false; error: AttendanceError } {
  const db = database ?? getDb()
  const row = db.select().from(tutorSessions).where(eq(tutorSessions.id, sessionId)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const side = sideOf(row, alias)
  if (!side) return { ok: false, error: { code: 'not_party' } }
  const existing = db
    .select({ id: tutorSessionCancellations.sessionId })
    .from(tutorSessionCancellations)
    .where(eq(tutorSessionCancellations.sessionId, sessionId))
    .get()
  if (existing) return { ok: false, error: { code: 'already_cancelled' } }
  const verdict = judgeCancel(row.startsAt, now)
  if (!verdict.ok) return { ok: false, error: { code: 'already_started' } }
  db.insert(tutorSessionCancellations)
    .values({ sessionId, side, kind: verdict.kind, at: now })
    .run()
  return { ok: true, kind: verdict.kind }
}

// ─── Open-request cap ────────────────────────────────────────────────────────

/** Requests this learner has sent that are still waiting, expired ones not counted. */
export function openRequestCount(learner: string, now: number, database?: LearningHubDB): number {
  const db = database ?? getDb()
  return db
    .select()
    .from(tutorRequests)
    .where(and(eq(tutorRequests.learner, learner), eq(tutorRequests.state, 'pending')))
    .all()
    .filter((r) => !requestExpired(r.createdAt, now)).length
}

export function openRequestsFull(learner: string, now: number, database?: LearningHubDB): boolean {
  return openRequestCount(learner, now, database) >= MAX_OPEN_REQUESTS
}

// ─── Weekly cap ──────────────────────────────────────────────────────────────

export function getWeeklyCap(tutor: string, database?: LearningHubDB): number | null {
  const db = database ?? getDb()
  return (
    db.select().from(tutorWeeklyCaps).where(eq(tutorWeeklyCaps.tutor, tutor)).get()?.cap ?? null
  )
}

export function setWeeklyCap(
  tutor: string,
  cap: number | null,
  now: number,
  database?: LearningHubDB,
): { ok: true; cap: number | null } | { ok: false; error: { code: 'bad_cap' } } {
  const db = database ?? getDb()
  if (cap === null) {
    db.delete(tutorWeeklyCaps).where(eq(tutorWeeklyCaps.tutor, tutor)).run()
    return { ok: true, cap: null }
  }
  if (!validWeeklyCap(cap)) return { ok: false, error: { code: 'bad_cap' } }
  db.insert(tutorWeeklyCaps)
    .values({ tutor, cap, updatedAt: now })
    .onConflictDoUpdate({ target: tutorWeeklyCaps.tutor, set: { cap, updatedAt: now } })
    .run()
  return { ok: true, cap }
}

/**
 * Sessions this tutor holds in the week of `at` that count against the cap: not cancelled, and
 * counting no-shows by the learner, which the spec keeps in the cap accounting (SOC-403 rule 4).
 */
export function acceptedInWeek(tutor: string, at: number, database?: LearningHubDB): number {
  const db = database ?? getDb()
  const start = weekStartUtc(at)
  const rows = db
    .select()
    .from(tutorSessions)
    .where(
      and(
        eq(tutorSessions.tutor, tutor),
        gte(tutorSessions.startsAt, start),
        lt(tutorSessions.startsAt, start + WEEK_MS),
      ),
    )
    .all()
  const cancelled = new Set(
    db
      .select({ id: tutorSessionCancellations.sessionId })
      .from(tutorSessionCancellations)
      .all()
      .map((c) => c.id),
  )
  return rows.filter((r) => !cancelled.has(r.id)).length
}

/** What a requester sees: the cap and the slots left in the week of `at`. */
export function capAvailability(
  tutor: string,
  at: number,
  database?: LearningHubDB,
): { cap: number | null; slotsLeft: number | null } {
  const cap = getWeeklyCap(tutor, database)
  return { cap, slotsLeft: slotsLeft(cap, acceptedInWeek(tutor, at, database)) }
}

/** True when accepting a session starting at `startsAt` would pass the tutor's weekly cap. */
export function weeklyCapReached(
  tutor: string,
  startsAt: number,
  database?: LearningHubDB,
): boolean {
  const left = capAvailability(tutor, startsAt, database).slotsLeft
  return left !== null && left <= 0
}

// ─── Counter-proposals ───────────────────────────────────────────────────────

export type CounterError =
  | { code: 'not_found' }
  | { code: 'not_party' }
  | { code: 'not_pending' }
  | { code: 'expired' }
  | { code: 'same_side' }
  | { code: 'bad_time' }
  | { code: 'bad_minutes' }
  | { code: 'limit' }
  | { code: 'no_open_counter' }
  | { code: 'own_counter' }

export interface TutorCounterView {
  id: string
  side: Side
  startsAt: number
  minutes: number
  state: 'open' | 'accepted' | 'superseded' | 'ended'
  createdAt: number
}

function requestSide(row: { tutor: string; learner: string }, alias: string): Side | null {
  return sideOf(row, alias)
}

export function listRequestCounters(
  requestId: string,
  database?: LearningHubDB,
): TutorCounterView[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(tutorRequestCounters)
    .where(eq(tutorRequestCounters.requestId, requestId))
    .orderBy(asc(tutorRequestCounters.createdAt))
    .all()
    .map((c) => ({
      id: c.id,
      side: c.side,
      startsAt: c.startsAt,
      minutes: c.minutes,
      state: c.state,
      createdAt: c.createdAt,
    }))
}

/**
 * One side proposes another time. The previous open counter is superseded. After two counters in a
 * row the request ends: it reads as expired for both sides, not declined.
 */
export function counterRequest(
  input: { id: string; requestId: string; alias: string; startsAt: number; minutes: number },
  now: number,
  database?: LearningHubDB,
):
  | { ok: true; counter: TutorCounterView; requestEnded: boolean }
  | { ok: false; error: CounterError } {
  const db = database ?? getDb()
  const req = db.select().from(tutorRequests).where(eq(tutorRequests.id, input.requestId)).get()
  if (!req) return { ok: false, error: { code: 'not_found' } }
  const side = requestSide(req, input.alias)
  if (!side) return { ok: false, error: { code: 'not_party' } }
  if (req.state !== 'pending') return { ok: false, error: { code: 'not_pending' } }
  if (requestExpired(req.createdAt, now)) return { ok: false, error: { code: 'expired' } }
  const history = listRequestCounters(input.requestId, db)
    .filter((c) => c.state !== 'ended')
    .map((c) => ({ by: c.side }))
  const verdict = judgeCounter(history, side, input.startsAt, input.minutes, now)
  if (!verdict.ok) return { ok: false, error: { code: verdict.reason } }
  const row: typeof tutorRequestCounters.$inferInsert = {
    id: input.id,
    requestId: input.requestId,
    side,
    startsAt: input.startsAt,
    minutes: input.minutes,
    state: verdict.endsRequest ? 'ended' : 'open',
    createdAt: now,
  }
  withTransaction((tx) => {
    tx.update(tutorRequestCounters)
      .set({ state: 'superseded' })
      .where(
        and(
          eq(tutorRequestCounters.requestId, input.requestId),
          eq(tutorRequestCounters.state, 'open'),
        ),
      )
      .run()
    tx.insert(tutorRequestCounters).values(row).run()
    // The second counter in a row ends the request; it reads as expired, never declined.
    if (verdict.endsRequest) {
      tx.update(tutorRequests)
        .set({ state: 'expired', answeredAt: now })
        .where(eq(tutorRequests.id, input.requestId))
        .run()
    }
  }, db)
  return {
    ok: true,
    counter: {
      id: input.id,
      side,
      startsAt: input.startsAt,
      minutes: input.minutes,
      state: row.state as TutorCounterView['state'],
      createdAt: now,
    },
    requestEnded: verdict.endsRequest,
  }
}

/** The side that did not make the open counter accepts it; the request becomes accepted. */
export function acceptCounter(
  requestId: string,
  alias: string,
  now: number,
  database?: LearningHubDB,
): { ok: true; counter: TutorCounterView } | { ok: false; error: CounterError } {
  const db = database ?? getDb()
  const req = db.select().from(tutorRequests).where(eq(tutorRequests.id, requestId)).get()
  if (!req) return { ok: false, error: { code: 'not_found' } }
  const side = requestSide(req, alias)
  if (!side) return { ok: false, error: { code: 'not_party' } }
  if (req.state !== 'pending') return { ok: false, error: { code: 'not_pending' } }
  const open = listRequestCounters(requestId, db).find((c) => c.state === 'open')
  if (!open) return { ok: false, error: { code: 'no_open_counter' } }
  if (open.side === side) return { ok: false, error: { code: 'own_counter' } }
  if (now - open.createdAt > COUNTER_WAIT_MS) return { ok: false, error: { code: 'expired' } }
  withTransaction((tx) => {
    tx.update(tutorRequestCounters)
      .set({ state: 'accepted' })
      .where(eq(tutorRequestCounters.id, open.id))
      .run()
    tx.update(tutorRequests)
      .set({ state: 'accepted', answeredAt: now })
      .where(eq(tutorRequests.id, requestId))
      .run()
  }, db)
  return { ok: true, counter: { ...open, state: 'accepted' } }
}

/**
 * When `alias` did not attend a session that was held to its close: the end time of each, inside
 * the no-show window. A cancelled session is never in this list. Support-only data; no listing shows it.
 */
export function ownNoShowTimes(alias: string, now: number, database?: LearningHubDB): number[] {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(tutorSessions)
    .where(and(gte(tutorSessions.endsAt, now - NO_SHOW_WINDOW_MS), lt(tutorSessions.endsAt, now)))
    .all()
    .filter(
      (r) => (r.tutor === alias || r.learner === alias) && now > r.endsAt + JOIN_CLOSES_AFTER_MS,
    )
  const out: number[] = []
  for (const r of rows) {
    const side: Side = r.tutor === alias ? 'tutor' : 'learner'
    const view = attendanceView(r.id, alias, now, db)
    if (view && view.outcome === `${side}_no_show`) out.push(r.endsAt)
  }
  return out
}

/** Whether `alias` may send new requests now, and if not, until when and why (a count, no score). */
export function requestPauseFor(
  alias: string,
  now: number,
  database?: LearningHubDB,
): RequestPause {
  return judgeRequestPause(ownNoShowTimes(alias, now, database), now)
}
