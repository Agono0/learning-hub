/**
 * Annotation change log and the history size cap (spec 18.51 VRS-001, VRS-007, VRS-008).
 *
 * Pure functions. The db layer stores the lines; this file decides what a line holds, how many are
 * kept and what the cap removes.
 *
 * Decisions (the spec's rules pull two ways):
 * - VRS-001 rule 5 says "no content beyond diff size" and VRS-008 rule 4 says a note edit keeps the
 *   text before the edit, up to 2000 characters. The log keeps the note text (that is what makes a
 *   note recoverable) and nothing else: a created, deleted or restored line carries the size of the
 *   highlight text, never the text.
 * - At most 50 lines per annotation, oldest dropped first.
 * - History per document is capped at 5 MB (spec proposal). Over the cap the oldest lines go first.
 */

export const ANNOTATION_LOG_MAX_LINES = 50
export const NOTE_BEFORE_MAX_CHARS = 2000
export const HISTORY_CAP_BYTES = 5 * 1024 * 1024

export type AnnotationLogField = 'created' | 'note' | 'deleted' | 'restored'

export interface AnnotationLogLine {
  annotationId: number
  /** ISO time of the change. */
  at: string
  field: AnnotationLogField
  /** The note text before the edit (cut to 2000 characters); null for the other fields. */
  before: string | null
  /** The note text after the edit (cut to 2000 characters); null for the other fields. */
  after: string | null
  /** Length of the text involved: the note after an edit, the highlight text for the others. */
  size: number
}

const cut = (s: string | null | undefined): string | null =>
  s == null ? null : s.length > NOTE_BEFORE_MAX_CHARS ? s.slice(0, NOTE_BEFORE_MAX_CHARS) : s

/** The line for an event. Returns null when nothing changed (a note saved with the same text). */
export function buildLogLine(args: {
  annotationId: number
  at: Date
  field: AnnotationLogField
  /** Highlight text length, for created, deleted and restored. */
  textLength?: number
  before?: string | null
  after?: string | null
}): AnnotationLogLine | null {
  const at = args.at.toISOString()
  if (args.field === 'note') {
    const before = args.before ?? null
    const after = args.after ?? null
    if (before === after) return null
    return {
      annotationId: args.annotationId,
      at,
      field: 'note',
      before: cut(before),
      after: cut(after),
      size: (after ?? '').length,
    }
  }
  return {
    annotationId: args.annotationId,
    at,
    field: args.field,
    before: null,
    after: null,
    size: Math.max(0, args.textLength ?? 0),
  }
}

/**
 * Add a line to one annotation's lines (oldest first) and drop the oldest beyond 50.
 * Returns the kept lines and how many were dropped.
 */
export function appendLogLine(
  lines: readonly AnnotationLogLine[],
  line: AnnotationLogLine,
): { lines: AnnotationLogLine[]; dropped: number } {
  const next = [...lines, line]
  const dropped = Math.max(0, next.length - ANNOTATION_LOG_MAX_LINES)
  return { lines: next.slice(dropped), dropped }
}

/** Bytes a line takes in storage (its JSON as UTF-8). */
export function lineBytes(line: AnnotationLogLine): number {
  return new TextEncoder().encode(JSON.stringify(line)).length
}

/**
 * Apply the per document cap to lines ordered oldest first. Over the cap the oldest lines are
 * removed until the rest fit; `removed` is what the one notice reports. A line that alone is larger
 * than the cap cannot exist (a line is at most about 4 KB), so the loop always ends.
 */
export function trimToCap(
  lines: readonly AnnotationLogLine[],
  capBytes: number = HISTORY_CAP_BYTES,
): { kept: AnnotationLogLine[]; removed: number; bytes: number } {
  let bytes = 0
  for (const l of lines) bytes += lineBytes(l)
  let removed = 0
  while (bytes > capBytes && removed < lines.length) {
    bytes -= lineBytes(lines[removed])
    removed++
  }
  return { kept: lines.slice(removed), removed, bytes }
}

/** The one notice shown when the cap removed lines; null when nothing was removed. */
export function capNotice(removed: number): { key: 'history.capRemoved'; count: number } | null {
  return removed > 0 ? { key: 'history.capRemoved', count: removed } : null
}
