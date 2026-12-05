/**
 * Learning HUB — Session notes repository (bundle 5 slice 5k, spec 08
 * file 26).
 *
 * Notes written during a focus session and the optional end reflection.
 * Every write goes through the core `buildSessionNote` rules (2000 char
 * cap, blank = nothing saved). Deletes are tombstones, so the 10 second
 * undo (AMB-2602 rule 4) restores the same row. Nothing here reads or
 * derives anything from the text beyond the user's own search (AMB-2606).
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import { NOTE_MAX_CHARS } from '@learning-hub/core/focus/notes/note-capture'
import {
  buildSessionNote,
  noteMatches,
  validateSubject,
  type NoteSubject,
  type SessionNoteInput,
} from '@learning-hub/core/focus/session-notes'
import { focusSessionNotes } from '../schema'
import { getDb, type LearningHubDB } from '../client'

export type SessionNoteRow = typeof focusSessionNotes.$inferSelect

/** Creates a note. Returns null when the text is blank (nothing to save). */
export function createSessionNote(
  input: SessionNoteInput & { sessionId?: string | null; id?: string },
  database?: LearningHubDB,
): SessionNoteRow | null {
  const draft = buildSessionNote(input)
  if (!draft) return null
  const conn = database ?? getDb()
  const row = {
    id: input.id ?? crypto.randomUUID(),
    sessionId: input.sessionId ?? null,
    kind: draft.kind,
    body: draft.text,
    offsetSeconds: draft.offsetSeconds,
    inBreak: draft.inBreak,
    subjectKind: null,
    subjectId: null,
    subjectLabel: null,
    createdAt: new Date().toISOString(),
    editedAt: null,
    deletedAt: null,
  } satisfies SessionNoteRow
  // Same id twice is the same note (the client saves on typing pauses).
  conn
    .insert(focusSessionNotes)
    .values(row)
    .onConflictDoUpdate({
      target: focusSessionNotes.id,
      set: { body: row.body, editedAt: row.createdAt },
    })
    .run()
  return conn.select().from(focusSessionNotes).where(eq(focusSessionNotes.id, row.id)).get() ?? row
}

/** Newest first; optional session filter and local search (AMB-2602 rule 1-2). */
export function listSessionNotes(
  opts: { sessionId?: string; query?: string; limit?: number } = {},
  database?: LearningHubDB,
): SessionNoteRow[] {
  const conn = database ?? getDb()
  const where = opts.sessionId
    ? and(isNull(focusSessionNotes.deletedAt), eq(focusSessionNotes.sessionId, opts.sessionId))
    : isNull(focusSessionNotes.deletedAt)
  let rows = conn
    .select()
    .from(focusSessionNotes)
    .where(where)
    .orderBy(desc(focusSessionNotes.createdAt))
    .all()
  if (opts.query) {
    const q = opts.query
    rows = rows.filter((r) => noteMatches(r.body, q) || noteMatches(r.subjectLabel ?? '', q))
  }
  return rows.slice(0, Math.min(500, Math.max(1, opts.limit ?? 200)))
}

/** Edit text: the note shows "edited" with this time (AMB-2602 rule 3). */
export function editSessionNote(
  id: string,
  body: string,
  database?: LearningHubDB,
): SessionNoteRow | undefined {
  const conn = database ?? getDb()
  const text = body.trim()
  if (text === '') throw new Error('A note cannot be empty. Delete it instead.')
  if (text.length > NOTE_MAX_CHARS) {
    throw new Error(`A note can be up to ${NOTE_MAX_CHARS} characters.`)
  }
  const res = conn
    .update(focusSessionNotes)
    .set({ body: text, editedAt: new Date().toISOString() })
    .where(and(eq(focusSessionNotes.id, id), isNull(focusSessionNotes.deletedAt)))
    .run()
  if ((res.changes ?? 0) === 0) return undefined
  return conn.select().from(focusSessionNotes).where(eq(focusSessionNotes.id, id)).get()
}

/** Attach to or detach from a subject; only ever user-initiated (AMB-2603 rule 2). */
export function setSessionNoteSubject(
  id: string,
  subject: NoteSubject | null,
  database?: LearningHubDB,
): SessionNoteRow | undefined {
  const conn = database ?? getDb()
  if (subject) {
    const errors = validateSubject(subject)
    if (errors.length > 0) throw new Error(errors.join(', '))
  }
  const res = conn
    .update(focusSessionNotes)
    .set({
      subjectKind: subject?.kind ?? null,
      subjectId: subject?.id ?? null,
      subjectLabel: subject?.label ?? null,
    })
    .where(and(eq(focusSessionNotes.id, id), isNull(focusSessionNotes.deletedAt)))
    .run()
  if ((res.changes ?? 0) === 0) return undefined
  return conn.select().from(focusSessionNotes).where(eq(focusSessionNotes.id, id)).get()
}

/** Tombstone. */
export function deleteSessionNote(id: string, database?: LearningHubDB): void {
  const conn = database ?? getDb()
  conn
    .update(focusSessionNotes)
    .set({ deletedAt: new Date().toISOString() })
    .where(eq(focusSessionNotes.id, id))
    .run()
}

/** Undo of a delete inside the undo window (the window itself is the UI's, AMB-2602 rule 4). */
export function restoreSessionNote(
  id: string,
  database?: LearningHubDB,
): SessionNoteRow | undefined {
  const conn = database ?? getDb()
  conn.update(focusSessionNotes).set({ deletedAt: null }).where(eq(focusSessionNotes.id, id)).run()
  return conn.select().from(focusSessionNotes).where(eq(focusSessionNotes.id, id)).get()
}

/**
 * Attaches the unattached notes of a session once its record exists. A
 * discarded session never gets a record, so its notes stay unattached
 * (AMB-2602 rule 5).
 */
export function attachNotesToSession(
  noteIds: string[],
  sessionId: string,
  database?: LearningHubDB,
): number {
  const conn = database ?? getDb()
  let n = 0
  for (const id of noteIds) {
    n +=
      conn
        .update(focusSessionNotes)
        .set({ sessionId })
        .where(and(eq(focusSessionNotes.id, id), isNull(focusSessionNotes.sessionId)))
        .run().changes ?? 0
  }
  return n
}
