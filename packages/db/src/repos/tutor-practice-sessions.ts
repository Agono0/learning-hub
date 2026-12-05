/**
 * Learning HUB, voice tutor practice sessions repository (migration 333, spec 46.05 MTC-504).
 *
 * Storage only. The session's shape (rung cap, when a reveal closes it, how attempts accumulate) lives in
 * `@learning-hub/core` (`nextTutorSessionState`), and this file never derives a value of its own.
 *
 * Two invariants are structural, not conventions:
 * 1. Nothing here writes a card, a revlog row or any FSRS field. The table has no columns for them.
 * 2. Every read and write is scoped to one owner, so a session id from another account finds nothing.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  EMPTY_TUTOR_SESSION,
  nextTutorSessionState,
  tutorTopicKey,
  type TutorSessionState,
  type TutorSessionTurn,
} from '@learning-hub/core/tutor-practice/session-record'
import { getDb, type LearningHubDB } from '../client'
import { tutorPracticeSessions, type TutorPracticeSessionRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date; id?: string }

/** Hard ceiling on one read, so a long practice history never becomes an unbounded response. */
export const TUTOR_PRACTICE_SESSIONS_MAX_LIST = 100

/** The learner's own words for the topic are stored as sent, capped at the route's own limit. */
export const TUTOR_PRACTICE_TOPIC_MAX = 300

export interface StartTutorPracticeSession {
  ownerId: string
  cardId?: number | null
  topic: string
}

function stateOf(row: TutorPracticeSessionRow): TutorSessionState {
  return {
    finalRung: row.finalRung,
    revealedAnswer: row.revealedAnswer,
    attemptCount: row.attemptCount,
    turnCount: row.turnCount,
    completedAt: row.completedAt,
  }
}

/** Open a session for this owner. The first turn is folded in by {@link appendTutorPracticeTurn}. */
export function startTutorPracticeSession(
  input: StartTutorPracticeSession,
  opts: Opts = {},
): TutorPracticeSessionRow {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const topic = input.topic.trim().slice(0, TUTOR_PRACTICE_TOPIC_MAX)
  return db
    .insert(tutorPracticeSessions)
    .values({
      id: opts.id ?? crypto.randomUUID(),
      ownerId: input.ownerId,
      cardId: input.cardId ?? null,
      topicKey: tutorTopicKey(topic),
      topic,
      ...EMPTY_TUTOR_SESSION,
      startedAt: at,
      lastTurnAt: at,
    })
    .returning()
    .get()
}

/**
 * Fold one turn into the owner's session and store the result. Returns undefined when the id is not this
 * owner's, which the route treats as "start a new session" rather than as an error: a stale id after a
 * reinstall should not fail a tutoring turn.
 */
export function appendTutorPracticeTurn(
  input: { ownerId: string; sessionId: string; turn: TutorSessionTurn },
  opts: Opts = {},
): TutorPracticeSessionRow | undefined {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const row = db
    .select()
    .from(tutorPracticeSessions)
    .where(
      and(
        eq(tutorPracticeSessions.id, input.sessionId),
        eq(tutorPracticeSessions.ownerId, input.ownerId),
      ),
    )
    .get()
  if (!row) return undefined
  const next = nextTutorSessionState(stateOf(row), input.turn, at)
  db.update(tutorPracticeSessions)
    .set({
      finalRung: next.finalRung,
      revealedAnswer: next.revealedAnswer,
      attemptCount: next.attemptCount,
      turnCount: next.turnCount,
      completedAt: next.completedAt,
      lastTurnAt: at,
    })
    .where(
      and(
        eq(tutorPracticeSessions.id, input.sessionId),
        eq(tutorPracticeSessions.ownerId, input.ownerId),
      ),
    )
    .run()
  return { ...row, ...next, lastTurnAt: at }
}

/** One session, if it is this owner's. */
export function getTutorPracticeSession(
  ownerId: string,
  sessionId: string,
  opts: Opts = {},
): TutorPracticeSessionRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(tutorPracticeSessions)
    .where(and(eq(tutorPracticeSessions.id, sessionId), eq(tutorPracticeSessions.ownerId, ownerId)))
    .get()
}

/**
 * The owner's recent sessions, newest first. `cardId` narrows it to one card, which is the read the review
 * path makes; without it the caller gets the whole practice history.
 */
export function listTutorPracticeSessions(
  ownerId: string,
  opts: Opts & { cardId?: number | null; limit?: number } = {},
): TutorPracticeSessionRow[] {
  const db = opts.db ?? getDb()
  const limit = Math.min(
    Math.max(Math.trunc(opts.limit ?? 20), 1),
    TUTOR_PRACTICE_SESSIONS_MAX_LIST,
  )
  const scope =
    opts.cardId === undefined || opts.cardId === null
      ? eq(tutorPracticeSessions.ownerId, ownerId)
      : and(
          eq(tutorPracticeSessions.ownerId, ownerId),
          eq(tutorPracticeSessions.cardId, opts.cardId),
        )
  return db
    .select()
    .from(tutorPracticeSessions)
    .where(scope)
    .orderBy(desc(tutorPracticeSessions.lastTurnAt))
    .limit(limit)
    .all()
}

/** The newest session for a card that revealed the answer, which is what a review screen shows. */
export function latestRevealedTutorPracticeSession(
  ownerId: string,
  cardId: number,
  opts: Opts = {},
): TutorPracticeSessionRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(tutorPracticeSessions)
    .where(
      and(
        eq(tutorPracticeSessions.ownerId, ownerId),
        eq(tutorPracticeSessions.cardId, cardId),
        eq(tutorPracticeSessions.revealedAnswer, true),
      ),
    )
    .orderBy(desc(tutorPracticeSessions.lastTurnAt))
    .get()
}
