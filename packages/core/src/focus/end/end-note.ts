/**
 * The session note at the end (spec 08 file 16, AMB-1601). One short note that
 * lands in the journal with a link back to the session, or nothing at all.
 */

/** Rule 1: the note is plain text, this long, and saved on blur and close. */
export const END_NOTE_MAX_CHARS = 500

/** Rule 2: a short local list of prompts, which can be turned off. */
export const NOTE_PROMPTS = ['What got in the way?', 'What helped?'] as const

export interface EndNote {
  text: string
  /** Rule 6: a private note never reaches a shared or public view. */
  private: boolean
}

/** Rule 1: plain text, single line, at most the limit. */
export function clampNote(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, END_NOTE_MAX_CHARS)
}

/** Rule 1: blur and close both save; typing does not. */
export function shouldSaveOn(event: 'blur' | 'close' | 'typing'): boolean {
  return event !== 'typing'
}

/** Rule 2: prompts rotate while they are on, and are absent when off. */
export function nextPrompt(index: number, enabled: boolean): string | null {
  if (!enabled) return null
  return NOTE_PROMPTS[index % NOTE_PROMPTS.length]
}

/** Rule 4: skipping leaves no empty entry behind. */
export function createsEntry(text: string): boolean {
  return clampNote(text).length > 0
}

export interface JournalLink {
  day: string
  sessionId: string
}

/** Rule 3: the note joins the journal entry for its day, linked to the session. */
export function journalLink(day: string, sessionId: string): JournalLink {
  return { day, sessionId }
}

/** Rule 5: notes are searchable from the journal. */
export function searchable(note: EndNote): boolean {
  return clampNote(note.text).length > 0
}

/** Rule 6: a private note is kept out of shared and public views. */
export function inSharedView(note: EndNote): boolean {
  return !note.private
}

/** Rule 7: deleting the session keeps the note and drops only the link. */
export function afterSessionDelete(note: EndNote): { note: EndNote; sessionLink: null } {
  return { note, sessionLink: null }
}
