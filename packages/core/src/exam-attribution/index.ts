/**
 * Question provenance and licensing (spec 24/16 ARE-186).
 *
 * Where a question came from, in the author's words, exported beside the
 * question and never turned into a claim the app cannot support.
 */
export type { ExamQuestionProvenance, ExamQuestionSource } from './types'
export { LICENSE_REMINDER_KEY, UNKNOWN_PROVENANCE, isExamQuestionSource } from './types'
export type { ExamAttributionViolation, ExamAttributionViolationCode } from './validate'
export { normaliseProvenance, provenanceLabelKey, validateProvenance } from './validate'
export type { AttributedQuestion, ProvenanceStatementLine } from './statement'
export { canCollapseProvenance, exportProvenanceBlock, provenanceStatement } from './statement'
