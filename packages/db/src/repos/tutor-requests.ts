/**
 * Tutoring requests (spec SOC-1102, SOC-1103). Rules live in `@learning-hub/core/tutoring`; this
 * file reads and writes `tutor_requests`. A learner asks one tutor or opens the ask to candidates,
 * a tutor accepts or declines with a reason from the fixed list, an unanswered ask expires at 72
 * hours instead of reading as a refusal, and a tutor who declined this learner twice is not asked
 * again. There is no price, rating or score anywhere.
 */
import { and, asc, desc, eq, gte } from 'drizzle-orm'
import {
  ASK_WINDOW_MS,
  judgeAskLimit,
  requestExpired,
  validDeclineReason,
  type DeclineReason,
} from '@learning-hub/core/tutoring'
import { getDb, type LearningHubDB } from '../client'
import { tutorRequests } from '../schema'
import { openRequestsFull, requestPauseFor, weeklyCapReached } from './tutor-attendance'
import { isBlockedByTutor } from './tutor-lifecycle'

export type TutorRequestState = 'pending' | 'accepted' | 'declined' | 'expired'

export interface RequestView {
  id: string
  learner: string
  tutor: string
  course: string
  topic: string | null
  rangeStart: number
  rangeEnd: number
  mode: 'single' | 'open'
  state: TutorRequestState
  declineReason: DeclineReason | null
  createdAt: number
}

export type TutorRequestError =
  | { code: 'not_found' }
  | { code: 'not_tutor' }
  | { code: 'not_learner' }
  | { code: 'same_person' }
  | { code: 'bad_range' }
  | { code: 'already_answered' }
  | { code: 'expired' }
  | { code: 'bad_reason' }
  | { code: 'declined_twice' }
  | { code: 'too_many_open' }
  | { code: 'cap_reached' }
  | { code: 'paused'; until: number; count: number }
  | { code: 'ask_limit'; limit: number; resetsAt: number; count: number }

/** Two declines and the tutor stops appearing for that learner (SOC-1102 rule 2). */
export const DECLINES_BEFORE_SILENT = 2

function toView(row: typeof tutorRequests.$inferSelect, now: number): RequestView {
  const state =
    row.state === 'pending' && requestExpired(row.createdAt, now)
      ? 'expired'
      : (row.state as TutorRequestState)
  return {
    id: row.id,
    learner: row.learner,
    tutor: row.tutor,
    course: row.course,
    topic: row.topic,
    rangeStart: row.rangeStart,
    rangeEnd: row.rangeEnd,
    mode: row.mode,
    state,
    declineReason: (row.declineReason as DeclineReason | null) ?? null,
    createdAt: row.createdAt,
  }
}

/** How many times this tutor has declined this learner. */
export function declinesBetween(tutor: string, learner: string, database?: LearningHubDB): number {
  const db = database ?? getDb()
  return db
    .select({ id: tutorRequests.id })
    .from(tutorRequests)
    .where(
      and(
        eq(tutorRequests.tutor, tutor),
        eq(tutorRequests.learner, learner),
        eq(tutorRequests.state, 'declined'),
      ),
    )
    .all().length
}

/** When each of this learner's asks was declined, so core can say whether to suggest the material (SOC-1107 rule 4). */
export function learnerDeclineTimes(learner: string, database?: LearningHubDB): number[] {
  const db = database ?? getDb()
  return db
    .select({ answeredAt: tutorRequests.answeredAt })
    .from(tutorRequests)
    .where(and(eq(tutorRequests.learner, learner), eq(tutorRequests.state, 'declined')))
    .all()
    .map((row) => row.answeredAt)
    .filter((at): at is number => typeof at === 'number')
}

export function askForTutor(
  input: {
    id: string
    learner: string
    tutor: string
    course: string
    topic?: string | null
    rangeStart: number
    rangeEnd: number
    mode: 'single' | 'open'
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; request: RequestView } | { ok: false; error: TutorRequestError } {
  const db = database ?? getDb()
  if (input.learner === input.tutor) return { ok: false, error: { code: 'same_person' } }
  if (!(input.rangeEnd > input.rangeStart) || input.rangeStart < now - 60_000) {
    return { ok: false, error: { code: 'bad_range' } }
  }
  if (declinesBetween(input.tutor, input.learner, db) >= DECLINES_BEFORE_SILENT) {
    return { ok: false, error: { code: 'declined_twice' } }
  }
  // A blocked learner sees the same refusal as an ordinary decline (SOC-1107 rule 5).
  if (isBlockedByTutor(input.tutor, input.learner, db)) {
    return { ok: false, error: { code: 'declined_twice' } }
  }
  if (openRequestsFull(input.learner, now, db)) {
    return { ok: false, error: { code: 'too_many_open' } }
  }
  const pause = requestPauseFor(input.learner, now, db)
  if (pause.paused) {
    return { ok: false, error: { code: 'paused', until: pause.until, count: pause.count } }
  }

  // Ten asks in a rolling seven days, counted whether the tutor answered or not (SOC-1107 rule 1).
  const recent = db
    .select({ createdAt: tutorRequests.createdAt })
    .from(tutorRequests)
    .where(
      and(
        eq(tutorRequests.learner, input.learner),
        gte(tutorRequests.createdAt, now - ASK_WINDOW_MS),
      ),
    )
    .all()
  const asks = judgeAskLimit(
    recent.map((r) => r.createdAt),
    now,
  )
  if (!asks.ok) {
    return {
      ok: false,
      error: { code: 'ask_limit', limit: asks.limit, resetsAt: asks.resetsAt, count: asks.count },
    }
  }
  const row: typeof tutorRequests.$inferInsert = {
    id: input.id,
    learner: input.learner,
    tutor: input.tutor,
    course: input.course,
    topic: input.topic ?? null,
    rangeStart: input.rangeStart,
    rangeEnd: input.rangeEnd,
    mode: input.mode,
    state: 'pending',
    createdAt: now,
  }
  db.insert(tutorRequests).values(row).run()
  return { ok: true, request: toView(row as typeof tutorRequests.$inferSelect, now) }
}

/** The asks waiting on one tutor and the asks one learner sent, newest first. */
export function requestsFor(
  alias: string,
  now: number,
  database?: LearningHubDB,
): { incoming: RequestView[]; mine: RequestView[] } {
  const db = database ?? getDb()
  const incoming = db
    .select()
    .from(tutorRequests)
    .where(and(eq(tutorRequests.tutor, alias), eq(tutorRequests.state, 'pending')))
    .orderBy(asc(tutorRequests.createdAt))
    .all()
    .map((r) => toView(r, now))
    .filter((r) => r.state === 'pending')
  const mine = db
    .select()
    .from(tutorRequests)
    .where(eq(tutorRequests.learner, alias))
    .orderBy(desc(tutorRequests.createdAt))
    .all()
    .map((r) => toView(r, now))
  return { incoming, mine }
}

/** The tutor answers: accept, or decline with a reason from the fixed list. */
export function answerRequest(
  id: string,
  alias: string,
  answer: 'accept' | 'decline',
  reason: string | null,
  now: number,
  database?: LearningHubDB,
): { ok: true; request: RequestView } | { ok: false; error: TutorRequestError } {
  const db = database ?? getDb()
  const row = db.select().from(tutorRequests).where(eq(tutorRequests.id, id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.tutor !== alias) return { ok: false, error: { code: 'not_tutor' } }
  if (row.state !== 'pending') return { ok: false, error: { code: 'already_answered' } }
  if (requestExpired(row.createdAt, now)) return { ok: false, error: { code: 'expired' } }
  if (answer === 'decline') {
    if (!reason || !validDeclineReason(reason)) return { ok: false, error: { code: 'bad_reason' } }
  }
  if (answer === 'accept' && weeklyCapReached(alias, row.rangeStart, db)) {
    return { ok: false, error: { code: 'cap_reached' } }
  }
  const state = answer === 'accept' ? 'accepted' : 'declined'
  db.update(tutorRequests)
    .set({
      state,
      declineReason: answer === 'decline' ? reason : null,
      answeredAt: now,
    })
    .where(eq(tutorRequests.id, id))
    .run()
  return {
    ok: true,
    request: toView(
      { ...row, state, declineReason: answer === 'decline' ? reason : null, answeredAt: now },
      now,
    ),
  }
}
