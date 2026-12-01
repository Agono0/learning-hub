/**
 * Finished and unfinished documents (spec 18/46 RSM-005).
 *
 * A document can be marked finished by hand, and optionally finished for the reader at 98 percent. Finished
 * documents leave the continue card but keep everything else, so reopening one resets nothing: the position,
 * the annotations and the history stay exactly as they were.
 */

export interface DocumentProgress {
  percent: number
  finished?: boolean
  /** ISO timestamp of the moment it was marked, for the list's ordering. */
  finishedAt?: string | null
}

/** A reader who reached this share has finished the document, when they asked for that rule. */
export const AUTO_FINISH_PERCENT = 98

/** Marking finished is a flag, never a reset. */
export function markFinished(doc: DocumentProgress, at: string): DocumentProgress {
  return { ...doc, finished: true, finishedAt: at }
}

/** Reopening clears the flag and keeps the position. */
export function reopen(doc: DocumentProgress): DocumentProgress {
  return { ...doc, finished: false, finishedAt: null }
}

/** Whether a document belongs on the continue card. */
export function showsInContinue(
  doc: DocumentProgress,
  opts: { autoFinish?: boolean } = {},
): boolean {
  if (doc.finished === true) return false
  if (opts.autoFinish === true && doc.percent >= AUTO_FINISH_PERCENT) return false
  return true
}

/** The state in words, so the flag is not only a colour or a checkmark. */
export function progressStateKey(doc: DocumentProgress): string {
  return doc.finished === true ? 'l6.reader.finish.finished' : 'l6.reader.finish.reading'
}

/** Bulk marking, which is the same flag applied to many documents at once. */
export function markManyFinished(
  docs: readonly DocumentProgress[],
  ids: readonly string[],
  at: string,
): DocumentProgress[] {
  const chosen = new Set(ids)
  return docs.map((doc, index) =>
    chosen.has((doc as DocumentProgress & { id?: string }).id ?? String(index))
      ? markFinished(doc, at)
      : doc,
  )
}
