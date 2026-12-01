/**
 * Provenance validation and normalisation (spec 24/16 ARE-186).
 *
 * A question saved without provenance is not an error: it gets `unknown` and
 * the editor shows that (rule 4). What is refused is a source type the app
 * cannot render, because that would export as a blank label.
 *
 * Pure: no clock, no IO, no storage.
 */
import {
  UNKNOWN_PROVENANCE,
  isExamQuestionSource,
  type ExamQuestionProvenance,
  type ExamQuestionSource,
} from './types'

export type ExamAttributionViolationCode = 'provenance_source_invalid'

export interface ExamAttributionViolation {
  code: ExamAttributionViolationCode
  path: string
  messageKey: string
  params?: Record<string, string>
}

/**
 * The provenance to store for a draft. Absent means `unknown` (rule 4); a
 * partial value keeps what the author gave and fills the rest with the
 * unknown shape, so a stored row is always complete.
 */
export function normaliseProvenance(
  provenance: Partial<ExamQuestionProvenance> | null | undefined,
): ExamQuestionProvenance {
  if (!provenance) return { ...UNKNOWN_PROVENANCE }
  const source: ExamQuestionSource = isExamQuestionSource(provenance.source)
    ? provenance.source
    : 'unknown'
  const ref = provenance.ref?.trim() ?? ''
  return {
    source,
    ref: ref === '' ? null : ref,
    licenseNote: provenance.licenseNote?.trim() ?? '',
  }
}

/** Validate a provenance value before it is saved. */
export function validateProvenance(
  provenance: Partial<ExamQuestionProvenance> | null | undefined,
): ExamAttributionViolation[] {
  if (!provenance || provenance.source === undefined) return []
  if (isExamQuestionSource(provenance.source)) return []
  return [
    {
      code: 'provenance_source_invalid',
      path: 'provenance.source',
      messageKey: 'exam.attribution.error.provenance_source_invalid',
      params: { source: String(provenance.source) },
    },
  ]
}

/** The plain label an author sees for a source type (rule 1). */
export function provenanceLabelKey(source: ExamQuestionSource): string {
  return `exam.attribution.source.${source}`
}
