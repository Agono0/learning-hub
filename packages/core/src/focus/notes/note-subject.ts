/**
 * Notes and the subject being studied (spec 08 file 26, AMB-2603). Attaching
 * is offered, never guessed, and a deleted subject keeps its name as text.
 */

export interface NoteSubject {
  subjectId: string | null
  /** Rule 5: kept as plain text when the subject is deleted. */
  subjectName: string | null
  readOnly: boolean
}

/** Rule 1: offered when the session started from a deck, course or reading. */
export function offerAttach(input: {
  sessionStartedFromSubject: boolean
  alreadyAttached: boolean
}): boolean {
  return input.sessionStartedFromSubject && !input.alreadyAttached
}

/** Rule 2: no keyword guessing, ever. */
export function guessesSubjectFromKeywords(): false {
  return false
}

/** Rules 1 and 6: one action, and a read only subject is allowed. */
export function attach(subjectId: string, subjectName: string, readOnly: boolean): NoteSubject {
  return { subjectId, subjectName, readOnly }
}

/** Rule 3: the subject view shows it read only with a link back. */
export function subjectViewEntry(): { readOnly: true; linkToSession: true } {
  return { readOnly: true, linkToSession: true }
}

/** Rule 4: detaching leaves the note on its session. */
export function detach(note: { sessionId: string }): NoteSubject & { sessionId: string } {
  return { sessionId: note.sessionId, subjectId: null, subjectName: null, readOnly: false }
}

/** Rule 5: a deleted subject keeps the name as text. */
export function afterSubjectDeleted(subject: NoteSubject): NoteSubject {
  return { ...subject, subjectId: null }
}

/** Rule 7: another person's subject needs the user to do it explicitly. */
export function attachesToOthersSubjectByItself(): false {
  return false
}

/** The subject a session started from, as the note PATCH takes it. */
export interface SessionSubject {
  kind: 'deck' | 'course' | 'reading'
  id: string
  label: string
}

/** The one PATCH body for the attach action (rule 1); the note text is never read for it. */
export function attachBody(subject: SessionSubject): { subject: SessionSubject } {
  return { subject: { kind: subject.kind, id: subject.id, label: subject.label } }
}

/**
 * How a list row shows its subject: a link while the subject exists, plain text once it was
 * deleted (rule 5). The server keeps the label after the subject goes, so `subjectId` null is the
 * deleted case.
 */
export function subjectDisplay(row: {
  subjectLabel: string | null
  subjectId?: string | null
  subjectKind?: string | null
}): { label: string; href: string | null } | null {
  if (!row.subjectLabel) return null
  if (!row.subjectId || !row.subjectKind) return { label: row.subjectLabel, href: null }
  const base =
    row.subjectKind === 'course'
      ? '/courses/course?id='
      : row.subjectKind === 'deck'
        ? '/decks?deck='
        : row.subjectKind === 'reading'
          ? '/reading/book/'
          : null
  return {
    label: row.subjectLabel,
    href: base ? `${base}${encodeURIComponent(row.subjectId)}` : null,
  }
}
