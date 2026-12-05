/**
 * Submitting work and knowing it arrived (spec LMS-091). Pure rules: no I/O, no clock, no storage.
 * The caps, the late mark and the "nothing was submitted" answer live here so the composer and the
 * handler read one source. The checksum itself is computed where the bytes are, and the reference is
 * generated where the row is written.
 */

export const TEXT_MAX = 20_000
export const FILES_MAX = 5
export const TOTAL_BYTES_MAX = 25 * 1024 * 1024

/** Latin capitals and digits only, in two groups: short enough to read over a phone. */
export const REFERENCE_PATTERN = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/

export interface SubmissionFile {
  name: string
  bytes: number
}

export interface SubmissionDraft {
  kind: string
  text?: string | null
  files?: SubmissionFile[]
}

export type SubmissionError =
  | { code: 'empty' }
  | { code: 'too_long'; limit: number }
  | { code: 'too_many_files'; limit: number }
  | { code: 'too_large'; limit: number }

/** What is wrong with a draft, or null when it may be sent. */
export function checkSubmission(draft: SubmissionDraft): SubmissionError | null {
  const text = draft.text ?? ''
  const files = draft.files ?? []
  if (text.trim().length === 0 && files.length === 0) return { code: 'empty' }
  if (text.length > TEXT_MAX) return { code: 'too_long', limit: TEXT_MAX }
  if (files.length > FILES_MAX) return { code: 'too_many_files', limit: FILES_MAX }
  const total = files.reduce((sum, file) => sum + file.bytes, 0)
  if (total > TOTAL_BYTES_MAX) return { code: 'too_large', limit: TOTAL_BYTES_MAX }
  return null
}

/** Characters left before the cap, so the composer can show the count near it. */
export function remainingChars(text: string): number {
  return TEXT_MAX - text.length
}

/** A submission after the due time is accepted and marked late, never refused. */
export function isLate(submittedAt: number, dueAt: number | null): boolean {
  return dueAt !== null && submittedAt > dueAt
}

/** A failed upload must not lose the work: the draft comes back unchanged, with the reason. */
export function afterFailure(
  draft: SubmissionDraft,
  reason: 'offline' | 'too_large' | 'failed',
): { draft: SubmissionDraft; submitted: false; reason: string } {
  return { draft, submitted: false, reason }
}

/** The sentence the composer shows when the connection was not confirmed. */
export const NOT_SUBMITTED = 'This work is not submitted yet. Keep it and try again.'

export function isReference(value: string): boolean {
  return REFERENCE_PATTERN.test(value)
}
