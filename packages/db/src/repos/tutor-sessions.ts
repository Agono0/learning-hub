/**
 * Tutoring session records (spec SOC-1104, SOC-1502). Rules live in `@learning-hub/core/tutoring`;
 * this file reads and writes `tutor_sessions`. A note is shown to the other side only when the
 * author shared it, both sides confirm, and a missed session can only be marked inside the core
 * window. There is no price or score column; ratings exist as a two-sided aggregate, shown only
 * above a minimum count and never attributed.
 */
import { and, desc, eq, isNotNull, or } from 'drizzle-orm'
import {
  aggregateRating,
  canEditRating,
  canMarkMissed,
  canRateAt,
  noteVisibleTo,
  sessionExpired,
  sessionState,
  validateNote,
  validateRating,
  type RatingAggregate,
  type RatingError,
  type SessionRecord,
  type SessionState,
} from '@learning-hub/core/tutoring'
import { getDb, type LearningHubDB } from '../client'
import { tutorSessions } from '../schema'

export type SessionError =
  | { code: 'not_found' }
  | { code: 'not_party' }
  | { code: 'bad_time' }
  | { code: 'same_person' }
  | { code: 'note_too_long' }
  | { code: 'cannot_mark_missed' }

function toCore(row: typeof tutorSessions.$inferSelect): SessionRecord {
  return {
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    tutorId: row.tutor,
    learnerId: row.learner,
    courseId: row.course,
    topic: row.topic,
    notes: { tutor: row.noteTutor ?? '', learner: row.noteLearner ?? '' },
    sharedNotes: { tutor: row.sharedTutor, learner: row.sharedLearner },
    markedMissedBy: row.markedMissedBy,
    confirmedBy: row.confirmedBy,
    cancelledBy: row.cancelledBy ?? null,
  }
}

export function scheduleSession(
  input: {
    id: string
    tutor: string
    learner: string
    course: string
    topic: string | null
    startsAt: number
    endsAt: number
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; id: string } | { ok: false; error: SessionError } {
  const db = database ?? getDb()
  if (input.tutor === input.learner) return { ok: false, error: { code: 'same_person' } }
  if (!Number.isFinite(input.startsAt) || !Number.isFinite(input.endsAt)) {
    return { ok: false, error: { code: 'bad_time' } }
  }
  if (input.endsAt <= input.startsAt) return { ok: false, error: { code: 'bad_time' } }
  db.insert(tutorSessions)
    .values({
      id: input.id,
      tutor: input.tutor,
      learner: input.learner,
      course: input.course,
      topic: input.topic,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      confirmedBy: [],
      createdAt: now,
    })
    .run()
  return { ok: true, id: input.id }
}

export interface SessionListItem {
  id: string
  role: 'tutor' | 'learner'
  other: string
  course: string
  topic: string | null
  startsAt: number
  endsAt: number
  state: SessionState
  reportFiled: boolean
  /** Set when a tutor's stop cancelled this session; the learner's line reads this, not a notice row. */
  cancelledBy: string | null
}

/** Sessions where the person is either side, newest first. A session past retention is dropped. */
export function listSessionsFor(
  alias: string,
  now: number,
  database?: LearningHubDB,
): SessionListItem[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(tutorSessions)
    .where(or(eq(tutorSessions.tutor, alias), eq(tutorSessions.learner, alias)))
    .orderBy(desc(tutorSessions.startsAt))
    .all()
    .filter((row) => !sessionExpired(toCore(row), now))
    .map((row) => {
      const core = toCore(row)
      return {
        id: row.id,
        role: row.tutor === alias ? ('tutor' as const) : ('learner' as const),
        other: row.tutor === alias ? row.learner : row.tutor,
        course: row.course,
        topic: row.topic,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        state: sessionState(core, now),
        reportFiled: row.endedForSafeguarding,
        cancelledBy: row.cancelledBy ?? null,
      }
    })
}

/** The record as one side sees it: the other note only appears when its author shared it. */
export function sessionView(
  id: string,
  viewer: string,
  now: number,
  database?: LearningHubDB,
): (SessionListItem & { notes: { mine: string; theirs: string | null } }) | null {
  const db = database ?? getDb()
  const row = db.select().from(tutorSessions).where(eq(tutorSessions.id, id)).get()
  if (!row) return null
  if (viewer !== row.tutor && viewer !== row.learner) return null
  const core = toCore(row)
  const mine = viewer === row.tutor ? 'tutor' : 'learner'
  const theirs = mine === 'tutor' ? 'learner' : 'tutor'
  const visible = noteVisibleTo(core, viewer, theirs)
  const mineText = mine === 'tutor' ? core.notes.tutor : core.notes.learner
  const theirsText = theirs === 'tutor' ? core.notes.tutor : core.notes.learner
  return {
    id: row.id,
    role: mine,
    other: mine === 'tutor' ? row.learner : row.tutor,
    course: row.course,
    topic: row.topic,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    state: sessionState(core, now),
    reportFiled: row.endedForSafeguarding,
    cancelledBy: row.cancelledBy ?? null,
    notes: { mine: mineText, theirs: visible ? theirsText || null : null },
  }
}

type PartyResult =
  { ok: true; row: typeof tutorSessions.$inferSelect } | { ok: false; error: SessionError }

function partyRow(id: string, alias: string, db: LearningHubDB): PartyResult {
  const row = db.select().from(tutorSessions).where(eq(tutorSessions.id, id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (alias !== row.tutor && alias !== row.learner)
    return { ok: false, error: { code: 'not_party' } }
  return { ok: true, row }
}

/** Both sides confirming is what makes a session held before its end time. */
export function confirmSession(
  id: string,
  alias: string,
  now: number,
  database?: LearningHubDB,
): { ok: true; state: SessionState } | { ok: false; error: SessionError } {
  const db = database ?? getDb()
  const found = partyRow(id, alias, db)
  if (!found.ok) return { ok: false, error: found.error }
  const core = toCore(found.row)
  const next = core.confirmedBy.includes(alias) ? core.confirmedBy : [...core.confirmedBy, alias]
  db.update(tutorSessions).set({ confirmedBy: next }).where(eq(tutorSessions.id, id)).run()
  return { ok: true, state: sessionState({ ...core, confirmedBy: next }, now) }
}

/** Marking missed is only possible after the end time and inside the core window. */
export function markSessionMissed(
  id: string,
  alias: string,
  now: number,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: SessionError } {
  const db = database ?? getDb()
  const found = partyRow(id, alias, db)
  if (!found.ok) return { ok: false, error: found.error }
  if (!canMarkMissed(toCore(found.row), alias, now)) {
    return { ok: false, error: { code: 'cannot_mark_missed' } }
  }
  db.update(tutorSessions).set({ markedMissedBy: alias }).where(eq(tutorSessions.id, id)).run()
  return { ok: true }
}

/** Saves your own note. `shared` decides whether the other side ever reads it. */
export function saveSessionNote(
  id: string,
  alias: string,
  text: string,
  shared: boolean,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: SessionError } {
  const db = database ?? getDb()
  const found = partyRow(id, alias, db)
  if (!found.ok) return { ok: false, error: found.error }
  if (!validateNote(text)) return { ok: false, error: { code: 'note_too_long' } }
  const asTutor = found.row.tutor === alias
  db.update(tutorSessions)
    .set(
      asTutor
        ? { noteTutor: text, sharedTutor: shared }
        : { noteLearner: text, sharedLearner: shared },
    )
    .where(eq(tutorSessions.id, id))
    .run()
  return { ok: true }
}

/** Ends a session. A safeguarding end is recorded, and the other side only sees that it ended. */
export function endSession(
  id: string,
  alias: string,
  forSafeguarding: boolean,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: SessionError } {
  const db = database ?? getDb()
  const found = partyRow(id, alias, db)
  if (!found.ok) return { ok: false, error: found.error }
  db.update(tutorSessions)
    .set({ endedBy: alias, endedForSafeguarding: forSafeguarding })
    .where(eq(tutorSessions.id, id))
    .run()
  return { ok: true }
}

export type RatingVerdict =
  | { ok: true; ratedAt: number }
  | { ok: false; error: RatingError | { code: 'not_found' } | { code: 'not_party' } }

/**
 * Each side rates the other once, 1 to 5 with an optional comment, and can correct it inside seven
 * days of the session's end. The write is the only place a score exists; every read goes through an
 * aggregate (SOC-403 rules 5 and 6).
 */
export function rateSession(
  input: { id: string; by: string; score: number; comment?: string | null; now: number },
  database?: LearningHubDB,
): RatingVerdict {
  const db = database ?? getDb()
  const row = db.select().from(tutorSessions).where(eq(tutorSessions.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const mine = input.by === row.tutor ? 'tutor' : input.by === row.learner ? 'learner' : null
  if (!mine) return { ok: false, error: { code: 'not_party' } }
  if (!canRateAt(row.endsAt, input.now)) return { ok: false, error: { code: 'not_after_session' } }
  const invalid = validateRating({ score: input.score, comment: input.comment ?? null })
  if (invalid) return { ok: false, error: invalid }
  const written = mine === 'tutor' ? row.tutorRatedAt : row.learnerRatedAt
  if (written != null && !canEditRating(row.endsAt, input.now)) {
    return { ok: false, error: { code: 'edit_window_closed' } }
  }
  const patch =
    mine === 'tutor'
      ? {
          tutorRating: input.score,
          tutorRatingComment: input.comment ?? null,
          tutorRatedAt: input.now,
        }
      : {
          learnerRating: input.score,
          learnerRatingComment: input.comment ?? null,
          learnerRatedAt: input.now,
        }
  db.update(tutorSessions).set(patch).where(eq(tutorSessions.id, input.id)).run()
  return { ok: true, ratedAt: input.now }
}

/**
 * What learners gave this tutor, as an aggregate, and nothing at all below the minimum count. No
 * individual score, no author and no count leaves here when the aggregate is null.
 */
export function tutorRatingAggregate(
  tutor: string,
  database?: LearningHubDB,
): RatingAggregate | null {
  const db = database ?? getDb()
  const rows = db
    .select({ score: tutorSessions.learnerRating })
    .from(tutorSessions)
    .where(and(eq(tutorSessions.tutor, tutor), isNotNull(tutorSessions.learnerRating)))
    .all()
  return aggregateRating(rows.map((row) => row.score as number))
}

/** What tutors gave this learner, under the same rule. */
export function learnerRatingAggregate(
  learner: string,
  database?: LearningHubDB,
): RatingAggregate | null {
  const db = database ?? getDb()
  const rows = db
    .select({ score: tutorSessions.tutorRating })
    .from(tutorSessions)
    .where(and(eq(tutorSessions.learner, learner), isNotNull(tutorSessions.tutorRating)))
    .all()
  return aggregateRating(rows.map((row) => row.score as number))
}
