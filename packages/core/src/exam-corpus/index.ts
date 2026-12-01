/**
 * Exam corpus (spec 24/09 ARE-128, 24/20 ARE-210 and ARE-211).
 *
 * Authored questions that live on a profile rather than on a card deck, with
 * a stable id per question, an append-only revision history, and a publish
 * that freezes the revisions a version was sat under.
 */
export type {
  ExamChoiceOption,
  ExamChoicePayload,
  ExamCorpusVersion,
  ExamMediaRef,
  ExamQuestion,
  ExamQuestionAtVersion,
  ExamQuestionDraft,
  ExamQuestionLevel,
  ExamQuestionPayload,
  ExamQuestionRevision,
  ExamQuestionType,
  ExamTextDirection,
  ExamTypedPayload,
} from './types'
export type {
  ExamPassage,
  ExamPassageAtVersion,
  ExamPassageDraft,
  ExamPassageFootnote,
  ExamPassageLanguage,
  ExamPassageViolation,
  ExamPassageViolationCode,
} from './passages'
export {
  countPassageWords,
  passageReadingMinutes,
  stripArabicMarks,
  toPassageAtVersion,
  validateExamPassage,
} from './passages'
export type {
  ExamCorpusAuditInput,
  ExamCorpusIssue,
  ExamCorpusIssueCode,
  ExamCorpusIssueSeverity,
} from './audit'
export { auditExamCorpus, passesExamCorpusHealthCheck } from './audit'
export {
  addChoiceOption,
  addFootnote,
  addMediaRef,
  blankChoiceOption,
  blankPassageDraft,
  blankQuestionDraft,
  passageStats,
  removeChoiceOption,
  removeFootnote,
  removeMediaRef,
  setOptionCorrect,
  setOptionFeedback,
  setOptionText,
  updateFootnote,
  updateMediaRef,
} from './editor'
export {
  fnv1a,
  isKeyChange,
  questionKeyHash,
  validateExamQuestion,
  type ExamCorpusViolation,
  type ExamCorpusViolationCode,
} from './validate'
