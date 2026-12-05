/**
 * Session notes and follow-up proposals (spec SOC-404). The rules live in
 * `@learning-hub/core/tutoring`; this file reads and writes `session_notes` and `session_followups`.
 * Only the two sides of a session can read or write here. Accepting a follow-up is the only thing
 * that creates a task, and the tutor's read never carries an outcome.
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  canAddFollowup,
  decideFollowup,
  tutorFollowupView,
  validateFollowup,
  validateSessionNote,
  type FollowupAction,
  type FollowupError,
  type FollowupRecord,
  type FollowupState,
  type TutorFollowupView,
} from '@learning-hub/core/tutoring'
import { getDb, type LearningHubDB } from '../client'
import { sessionFollowups, sessionNotes, tutorSessions } from '../schema'

export type NoteError = { code: 'not_found' } | { code: 'not_party' } | FollowupError

export interface TutorSessionNoteRow {
  id: string
  author: string
  body: string
  createdAt: number
}

export interface FollowupRow extends FollowupRecord {
  tutor: string
  createdAt: number
  decidedAt: number | null
}

type SessionRow = typeof tutorSessions.$inferSelect

function sessionRow(id: string, db: LearningHubDB): SessionRow | null {
  return db.select().from(tutorSessions).where(eq(tutorSessions.id, id)).get() ?? null
}

function isParty(row: SessionRow, alias: string): boolean {
  return row.tutor === alias || row.learner === alias
}

/** A note is up to 1000 characters and belongs to the session's two sides (rule 1). */
export function addTutorSessionNote(
  input: { id: string; sessionId: string; author: string; body: string; now: number },
  database?: LearningHubDB,
): { ok: true; id: string } | { ok: false; error: NoteError } {
  const db = database ?? getDb()
  const session = sessionRow(input.sessionId, db)
  if (!session) return { ok: false, error: { code: 'not_found' } }
  if (!isParty(session, input.author)) return { ok: false, error: { code: 'not_party' } }
  const invalid = validateSessionNote(input.body)
  if (invalid) return { ok: false, error: invalid }
  db.insert(sessionNotes)
    .values({
      id: input.id,
      sessionId: input.sessionId,
      author: input.author,
      body: input.body.trim(),
      createdAt: input.now,
    })
    .run()
  return { ok: true, id: input.id }
}

/** Notes are read by the two sides only, oldest first. */
export function listTutorSessionNotes(
  sessionId: string,
  viewer: string,
  database?: LearningHubDB,
): { ok: true; notes: TutorSessionNoteRow[] } | { ok: false; error: NoteError } {
  const db = database ?? getDb()
  const session = sessionRow(sessionId, db)
  if (!session) return { ok: false, error: { code: 'not_found' } }
  if (!isParty(session, viewer)) return { ok: false, error: { code: 'not_party' } }
  const rows = db
    .select()
    .from(sessionNotes)
    .where(eq(sessionNotes.sessionId, sessionId))
    .orderBy(asc(sessionNotes.createdAt))
    .all()
  return {
    ok: true,
    notes: rows.map((row) => ({
      id: row.id,
      author: row.author,
      body: row.body,
      createdAt: row.createdAt,
    })),
  }
}

/**
 * A follow-up arrives as a proposal: no task id, state `proposed`, and at most three per session.
 * Only the tutor of the session proposes, and the learner is taken from the session record.
 */
export function addSessionFollowup(
  input: {
    id: string
    sessionId: string
    tutor: string
    title: string
    dueAt?: number | null
    link?: string | null
    now: number
  },
  database?: LearningHubDB,
): { ok: true; id: string } | { ok: false; error: NoteError } {
  const db = database ?? getDb()
  const session = sessionRow(input.sessionId, db)
  if (!session) return { ok: false, error: { code: 'not_found' } }
  if (session.tutor !== input.tutor) return { ok: false, error: { code: 'not_party' } }
  const existing = db
    .select({ id: sessionFollowups.id })
    .from(sessionFollowups)
    .where(eq(sessionFollowups.sessionId, input.sessionId))
    .all()
  if (!canAddFollowup(existing.length)) return { ok: false, error: { code: 'too_many_followups' } }
  const invalid = validateFollowup({
    title: input.title,
    dueAt: input.dueAt ?? null,
    link: input.link ?? null,
  })
  if (invalid) return { ok: false, error: invalid }
  db.insert(sessionFollowups)
    .values({
      id: input.id,
      sessionId: input.sessionId,
      tutor: input.tutor,
      learner: session.learner,
      title: input.title.trim(),
      dueAt: input.dueAt ?? null,
      link: input.link ?? null,
      state: 'proposed',
      taskId: null,
      createdAt: input.now,
    })
    .run()
  return { ok: true, id: input.id }
}

function toFollowup(row: typeof sessionFollowups.$inferSelect): FollowupRow {
  return {
    id: row.id,
    sessionId: row.sessionId,
    tutor: row.tutor,
    learnerId: row.learner,
    taskId: row.taskId ?? null,
    state: row.state as FollowupState,
    title: row.title,
    dueAt: row.dueAt ?? null,
    link: row.link ?? null,
    createdAt: row.createdAt,
    decidedAt: row.decidedAt ?? null,
  }
}

/** The learner sees each proposal and what became of it, including `declined`. */
export function followupsForLearner(
  sessionId: string,
  learner: string,
  database?: LearningHubDB,
): { ok: true; followups: FollowupRow[] } | { ok: false; error: NoteError } {
  const db = database ?? getDb()
  const session = sessionRow(sessionId, db)
  if (!session) return { ok: false, error: { code: 'not_found' } }
  if (session.learner !== learner) return { ok: false, error: { code: 'not_party' } }
  const rows = db
    .select()
    .from(sessionFollowups)
    .where(and(eq(sessionFollowups.sessionId, sessionId), eq(sessionFollowups.learner, learner)))
    .orderBy(asc(sessionFollowups.createdAt))
    .all()
  return { ok: true, followups: rows.map(toFollowup) }
}

/** The tutor's read: the proposal as sent, with no state and no task id (rule 4). */
export function followupsForTutor(
  sessionId: string,
  tutor: string,
  database?: LearningHubDB,
): { ok: true; followups: TutorFollowupView[] } | { ok: false; error: NoteError } {
  const db = database ?? getDb()
  const session = sessionRow(sessionId, db)
  if (!session) return { ok: false, error: { code: 'not_found' } }
  if (session.tutor !== tutor) return { ok: false, error: { code: 'not_party' } }
  const rows = db
    .select()
    .from(sessionFollowups)
    .where(eq(sessionFollowups.sessionId, sessionId))
    .orderBy(asc(sessionFollowups.createdAt))
    .all()
  return { ok: true, followups: rows.map((row) => tutorFollowupView(toFollowup(row))) }
}

/**
 * Accepting creates a real task in the learner's planner and keeps the session link on the row;
 * declining leaves nothing. Only the learner decides, and only once (rule 3).
 */
export function decideSessionFollowup(
  input: {
    id: string
    learner: string
    action: FollowupAction
    now: number
    createTask?: (proposal: {
      title: string
      dueAt: number | null
      link: string | null
      sessionId: string
    }) => number
  },
  database?: LearningHubDB,
): { ok: true; state: FollowupState; taskId: number | null } | { ok: false; error: NoteError } {
  const db = database ?? getDb()
  const row = db.select().from(sessionFollowups).where(eq(sessionFollowups.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.learner !== input.learner) return { ok: false, error: { code: 'not_party' } }
  const verdict = decideFollowup(row.state as FollowupState, input.action)
  if (!verdict.ok) return { ok: false, error: verdict.error }
  let taskId: number | null = null
  if (verdict.state === 'accepted') {
    if (!input.createTask) return { ok: false, error: { code: 'not_found' } }
    taskId = input.createTask({
      title: row.title,
      dueAt: row.dueAt ?? null,
      link: row.link ?? null,
      sessionId: row.sessionId,
    })
  }
  db.update(sessionFollowups)
    .set({ state: verdict.state, taskId, decidedAt: input.now })
    .where(eq(sessionFollowups.id, input.id))
    .run()
  return { ok: true, state: verdict.state, taskId }
}
