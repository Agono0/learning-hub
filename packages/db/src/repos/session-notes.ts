/**
 * Learning HUB — Session notes repository (bundle 5 slice 5k, spec 08
 * file 26).
 *
 * Notes written during a focus session and the optional end reflection.
 * Every write goes through the core `buildSessionNote` rules (2000 char
 * cap, blank = nothing saved). Deletes are tombstones, so the 10 second
 * undo (AMB-2602 rule 4) restores the same row. Nothing here reads or
 * derives anything from the text beyond the user's own search (AMB-2606).
 *
 * Every function here takes the workspace it acts for, as a required argument, and filters on it
 * (#5493). A note is written while its session is still running, so it is created before the
 * session record exists and cannot take its workspace from the session: it carries the writer's
 * write scope in its own column, and `773` backfilled the notes that already had a session from
 * that session. `null` is the install's own notes, which is what a row written before the column
 * meant, and what a single-device install writes.
 */
import { and, desc, eq, isNull, type SQL } from 'drizzle-orm'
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

/** The predicate every read and write here carries: the note belongs to this workspace. */
function noteScope(workspaceId: string | null): SQL {
  return workspaceId === null
    ? isNull(focusSessionNotes.workspaceId)
    : eq(focusSessionNotes.workspaceId, workspaceId)
}

/**
 * What one create did. `id-taken` is an id that already exists outside the caller's scope: the
 * caller named it, so the route can say so without confirming whose it is, and the row is left
 * exactly as it was. An id inside the caller's scope is the retry the upsert exists for.
 */
export type SessionNoteCreate =
  { kind: 'created'; note: SessionNoteRow } | { kind: 'blank' } | { kind: 'id-taken' }

/** Creates a note. Returns `blank` when the text is blank (nothing to save). */
export function createSessionNote(
  input: SessionNoteInput & { sessionId?: string | null; id?: string },
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionNoteCreate {
  const draft = buildSessionNote(input)
  if (!draft) return { kind: 'blank' }
  const conn = database ?? getDb()
  const row = {
    id: input.id ?? crypto.randomUUID(),
    sessionId: input.sessionId ?? null,
    workspaceId,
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
  // An id that exists outside this workspace is refused, not overwritten: an overwrite reachable by
  // an id alone is worse than a read, because the person it hits cannot tell it happened.
  const existing = conn
    .select()
    .from(focusSessionNotes)
    .where(eq(focusSessionNotes.id, row.id))
    .get()
  if (existing && existing.workspaceId !== workspaceId) return { kind: 'id-taken' }
  // Same id twice is the same note: the client saves on typing pauses, and a POST whose response
  // was lost is retried with the same id. Only an id inside the caller's own scope reaches here.
  conn
    .insert(focusSessionNotes)
    .values(row)
    .onConflictDoUpdate({
      target: focusSessionNotes.id,
      set: { body: row.body, editedAt: row.createdAt },
    })
    .run()
  const saved =
    conn.select().from(focusSessionNotes).where(eq(focusSessionNotes.id, row.id)).get() ?? row
  return { kind: 'created', note: saved }
}

/** Newest first; optional session filter and local search (AMB-2602 rule 1-2). */
export function listSessionNotes(
  opts: { sessionId?: string; query?: string; limit?: number },
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionNoteRow[] {
  const conn = database ?? getDb()
  const conditions: (SQL | undefined)[] = [
    isNull(focusSessionNotes.deletedAt),
    noteScope(workspaceId),
  ]
  if (opts.sessionId) conditions.push(eq(focusSessionNotes.sessionId, opts.sessionId))
  let rows = conn
    .select()
    .from(focusSessionNotes)
    .where(and(...conditions))
    .orderBy(desc(focusSessionNotes.createdAt))
    .all()
  if (opts.query) {
    const q = opts.query
    rows = rows.filter((r) => noteMatches(r.body, q) || noteMatches(r.subjectLabel ?? '', q))
  }
  return rows.slice(0, Math.min(500, Math.max(1, opts.limit ?? 200)))
}

/** The row, when it is this workspace's and not deleted. */
function noteInScope(
  id: string,
  workspaceId: string | null,
  conn: LearningHubDB,
): SessionNoteRow | undefined {
  return conn
    .select()
    .from(focusSessionNotes)
    .where(
      and(
        eq(focusSessionNotes.id, id),
        noteScope(workspaceId),
        isNull(focusSessionNotes.deletedAt),
      ),
    )
    .get()
}

/** Edit text: the note shows "edited" with this time (AMB-2602 rule 3). */
/**
 * A note the caller asked for that the note rules refuse: empty text, too long, a bad subject. These
 * are the caller's fault and the route maps them to a 400. Anything else thrown from this module is a
 * fault and must not be reported as one - which is why this class exists rather than a bare Error.
 */
export class SessionNoteInputError extends Error {}

export function editSessionNote(
  id: string,
  body: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionNoteRow | undefined {
  const conn = database ?? getDb()
  const text = body.trim()
  if (text === '') throw new SessionNoteInputError('A note cannot be empty. Delete it instead.')
  if (text.length > NOTE_MAX_CHARS) {
    throw new SessionNoteInputError(`A note can be up to ${NOTE_MAX_CHARS} characters.`)
  }
  const res = conn
    .update(focusSessionNotes)
    .set({ body: text, editedAt: new Date().toISOString() })
    .where(
      and(
        eq(focusSessionNotes.id, id),
        noteScope(workspaceId),
        isNull(focusSessionNotes.deletedAt),
      ),
    )
    .run()
  if ((res.changes ?? 0) === 0) return undefined
  return noteInScope(id, workspaceId, conn)
}

/** Attach to or detach from a subject; only ever user-initiated (AMB-2603 rule 2). */
export function setSessionNoteSubject(
  id: string,
  subject: NoteSubject | null,
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionNoteRow | undefined {
  const conn = database ?? getDb()
  if (subject) {
    const errors = validateSubject(subject)
    if (errors.length > 0) throw new SessionNoteInputError(errors.join(', '))
  }
  const res = conn
    .update(focusSessionNotes)
    .set({
      subjectKind: subject?.kind ?? null,
      subjectId: subject?.id ?? null,
      subjectLabel: subject?.label ?? null,
    })
    .where(
      and(
        eq(focusSessionNotes.id, id),
        noteScope(workspaceId),
        isNull(focusSessionNotes.deletedAt),
      ),
    )
    .run()
  if ((res.changes ?? 0) === 0) return undefined
  return noteInScope(id, workspaceId, conn)
}

/**
 * Tombstone. Answers how many rows it touched rather than throwing on an id that is not the
 * caller's: a delete of something already gone is not an error to the person pressing it, and the
 * scope means a foreign id touches nothing.
 */
export function deleteSessionNote(
  id: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): number {
  const conn = database ?? getDb()
  const res = conn
    .update(focusSessionNotes)
    .set({ deletedAt: new Date().toISOString() })
    .where(and(eq(focusSessionNotes.id, id), noteScope(workspaceId)))
    .run()
  return res.changes ?? 0
}

/** Undo of a delete inside the undo window (the window itself is the UI's, AMB-2602 rule 4). */
export function restoreSessionNote(
  id: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionNoteRow | undefined {
  const conn = database ?? getDb()
  const res = conn
    .update(focusSessionNotes)
    .set({ deletedAt: null })
    .where(and(eq(focusSessionNotes.id, id), noteScope(workspaceId)))
    .run()
  if ((res.changes ?? 0) === 0) return undefined
  return noteInScope(id, workspaceId, conn)
}

/**
 * Attaches the unattached notes of a session once its record exists. A
 * discarded session never gets a record, so its notes stay unattached
 * (AMB-2602 rule 5).
 *
 * The notes have to be the caller's too: a note written before this column existed carries the
 * install's own scope and stays out of a workspace's reach, which is the owner's rule.
 */
export function attachNotesToSession(
  noteIds: string[],
  sessionId: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): number {
  const conn = database ?? getDb()
  let n = 0
  for (const id of noteIds) {
    n +=
      conn
        .update(focusSessionNotes)
        .set({ sessionId })
        .where(
          and(
            eq(focusSessionNotes.id, id),
            isNull(focusSessionNotes.sessionId),
            noteScope(workspaceId),
          ),
        )
        .run().changes ?? 0
  }
  return n
}
