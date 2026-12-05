/**
 * Question provenance and licensing (spec 24/16 ARE-186).
 *
 * Every imported or authored question says where it came from: a source type,
 * a free-text reference and a license note when one is known. The app never
 * asserts a license (rule 2): the note is the author's words, carried through
 * to exports unchanged, with a reminder that past papers may have usage terms.
 *
 * Rule 4 is why `unknown` exists as a real value: a question written before
 * provenance was recorded shows "unknown", never a fabricated source.
 *
 * Pure: no clock, no IO, no storage.
 */
export type ExamQuestionSource =
  'authored' | 'pasted' | 'file_import' | 'deck_import' | 'web_capture' | 'unknown'

/** One question's provenance, as it is stored and exported. */
export interface ExamQuestionProvenance {
  source: ExamQuestionSource
  /** Free text: a file name, a deck title, a URL the author captured from. */
  ref: string | null
  /** The author's license note; empty when nothing is known. */
  licenseNote: string
}

/** What a question with no recorded provenance shows (rule 4). */
export const UNKNOWN_PROVENANCE: ExamQuestionProvenance = {
  source: 'unknown',
  ref: null,
  licenseNote: '',
}

/** The reminder shown wherever a license note is edited (rule 2). */
export const LICENSE_REMINDER_KEY = 'exam.attribution.licenseReminder'

const SOURCES: readonly ExamQuestionSource[] = [
  'authored',
  'pasted',
  'file_import',
  'deck_import',
  'web_capture',
  'unknown',
]

/** True when the value is one of the source types the app renders. */
export function isExamQuestionSource(value: unknown): value is ExamQuestionSource {
  return typeof value === 'string' && SOURCES.includes(value as ExamQuestionSource)
}
