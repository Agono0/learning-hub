/**
 * Session notes and reflection (spec 08 file 26, AMB-2600, 2601, 2602,
 * 2603, 2606). Pure rules; the db repo and the web layer call these so
 * every surface enforces the same limits.
 *
 * Privacy by construction (AMB-2606): nothing here analyses note text.
 * There is no sentiment, topic, word count or score function, and the
 * only event payload helper carries ids and a length bucket, never
 * text. AMB-2604 (sync conflicts) and AMB-2605 (shared device mode) are
 * not implemented: they need sync infrastructure and a device mode.
 */

import { NOTE_MAX_CHARS, acceptText } from './notes/note-capture'
import { DELETE_UNDO_SECONDS } from './notes/notes-list'
import { REFLECTION_TIMEOUT_SECONDS, shouldShow } from './notes/reflection'

/**
 * A note is plain text up to this many characters (AMB-2600 rule 2). Defined
 * once, in `notes/note-capture.ts`; the name stays here for the callers that
 * already import it from this module.
 */
export { NOTE_MAX_CHARS }

/** The end-of-session prompt closes by itself after this, saving nothing (AMB-2601 rule 7). */
export const REFLECTION_AUTODISMISS_SECONDS = REFLECTION_TIMEOUT_SECONDS

/** A deleted note can be restored for this long (AMB-2602 rule 4). */
export const NOTE_UNDO_SECONDS = DELETE_UNDO_SECONDS

/** A note over the limit is refused, with the limit in the message (AMB-2600 rule 2). */
export class NoteTooLongError extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'NoteTooLongError'
  }
}

export type SessionNoteKind = 'note' | 'reflection'

/** A subject a note can be attached to by the user (AMB-2603). */
export type NoteSubjectKind = 'deck' | 'course' | 'reading'

export interface SessionNoteInput {
  text: string
  kind: SessionNoteKind
  /** Seconds since the session started (AMB-2600 rule 4). Reflections use 0. */
  offsetSeconds: number
  /** Written during a break: attached to the break, marked as such (rule 7). */
  inBreak?: boolean
}

export interface SessionNoteDraft {
  text: string
  kind: SessionNoteKind
  offsetSeconds: number
  inBreak: boolean
}

/**
 * Validates a note. Returns the cleaned draft or null when there is
 * nothing to save (blank text is skipped, never stored as an empty
 * entry - AMB-2601 rule 2). Text is trimmed. Over the limit is refused with the
 * limit stated, never cut silently (AMB-2600 rule 2): this throws instead.
 */
export function buildSessionNote(input: SessionNoteInput): SessionNoteDraft | null {
  const text = input.text.trim()
  if (text === '') return null
  const accepted = acceptText(text)
  if (accepted.refused) throw new NoteTooLongError(accepted.reason ?? '')
  if (!Number.isFinite(input.offsetSeconds) || input.offsetSeconds < 0) {
    throw new Error('offsetSeconds must be a non-negative number')
  }
  return {
    text,
    kind: input.kind,
    offsetSeconds: Math.round(input.offsetSeconds),
    inBreak: input.inBreak === true,
  }
}

/** Seconds from session start to now, for a note's offset (never negative). */
export function noteOffsetSeconds(startedAtMs: number, nowMs: number): number {
  return Math.max(0, Math.round((nowMs - startedAtMs) / 1000))
}

/**
 * Whether the end-of-session prompt appears (AMB-2601 rules 3-4): once
 * per session, never again for it, and never when reflections are off.
 */
export function shouldShowReflection(state: {
  alreadyShown: boolean
  reflectionsEnabled: boolean
}): boolean {
  return shouldShow({
    enabled: state.reflectionsEnabled,
    alreadyShownThisSession: state.alreadyShown,
  })
}

/**
 * Search folding (AMB-2602 rule 2 + Arabic note): lowercases, strips
 * Arabic diacritics and tatweel, and folds alef/ya/ta-marbuta variants
 * so a search for one spelling finds the others. Local only.
 */
export function foldForSearch(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** True when every word of the query appears in the text after folding. */
export function noteMatches(text: string, query: string): boolean {
  const words = foldForSearch(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const hay = foldForSearch(text)
  return words.every((w) => hay.includes(w))
}

/**
 * Highlight ranges in the ORIGINAL text for the matched words. Folding
 * keeps one char per char for the folds above, so indexes line up; if
 * the lengths ever differ no highlight is returned (never a wrong one).
 */
export function highlightRanges(text: string, query: string): [number, number][] {
  const folded = foldForSearch(text)
  if (folded.length !== text.length) return []
  const ranges: [number, number][] = []
  for (const word of foldForSearch(query).split(/\s+/).filter(Boolean)) {
    let from = 0
    for (;;) {
      const at = folded.indexOf(word, from)
      if (at === -1) break
      ranges.push([at, at + word.length])
      from = at + word.length
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  // Merge overlaps so the UI renders each span once.
  const merged: [number, number][] = []
  for (const r of ranges) {
    const last = merged[merged.length - 1]
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1])
    else merged.push([r[0], r[1]])
  }
  return merged
}

/**
 * The only analytics-safe description of a note event (AMB-2606 rule
 * 7): what happened and how long the text was in coarse buckets. The
 * text itself has no path into an event.
 */
export function noteEventPayload(
  action: 'created' | 'edited' | 'deleted',
  text: string,
): { action: string; sizeBucket: 'empty' | 'short' | 'long' } {
  const n = text.trim().length
  return { action, sizeBucket: n === 0 ? 'empty' : n <= 140 ? 'short' : 'long' }
}

/** Subject attach (AMB-2603): the label is kept as text so a deleted subject leaves its name. */
export interface NoteSubject {
  kind: NoteSubjectKind
  id: string
  label: string
}

export function validateSubject(subject: NoteSubject): string[] {
  const errors: string[] = []
  if (!['deck', 'course', 'reading'].includes(subject.kind)) errors.push('unknown subject kind')
  if (subject.id.trim() === '' || subject.id.length > 80) errors.push('subject id required')
  if (subject.label.trim() === '' || subject.label.length > 200)
    errors.push('subject label required')
  return errors
}
