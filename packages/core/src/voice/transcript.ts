/**
 * Optional transcripts for voice notes (COL-693).
 * Opt-in per note, free or local tools only, editable by the author, and safety-filtered.
 */
import { filterContentSafety } from '../online'

/** Engines that run for free or on the device. Anything else is refused. */
const ALLOWED_ENGINES = new Set(['local', 'free'])

export interface TranscribedNote {
  id: string
  authorId: string
  transcript: string | null
  transcriptOn: boolean
}

export function transcriptEngineAllowed(engine: string): boolean {
  return ALLOWED_ENGINES.has(engine)
}

/** A transcript is created only when the member turned it on for this note. */
export function requestTranscript(note: TranscribedNote, engine: string): { ok: boolean; reason?: string } {
  if (!note.transcriptOn) return { ok: false, reason: 'not_opted_in' }
  if (!transcriptEngineAllowed(engine)) return { ok: false, reason: 'engine_not_allowed' }
  return { ok: true }
}

/**
 * Apply a transcription result. A failed run leaves the note exactly as it was.
 * A successful text passes the safety filter before it is stored.
 */
export function applyTranscriptResult(
  note: TranscribedNote,
  result: { ok: true; text: string } | { ok: false },
): TranscribedNote {
  if (!result.ok) return note
  const filtered = filterContentSafety(result.text)
  return { ...note, transcript: filtered.clean }
}

/** Only the author can edit a transcript. */
export function editTranscript(
  note: TranscribedNote,
  actorId: string,
  text: string,
): TranscribedNote {
  if (actorId !== note.authorId) return note
  return { ...note, transcript: filterContentSafety(text).clean }
}
