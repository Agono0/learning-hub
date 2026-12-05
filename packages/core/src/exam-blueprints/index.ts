/**
 * Exam blueprints (spec 24/22 ARE-222, validation ARE-227).
 *
 * The reusable structure of an exam without its questions: the same config the
 * simulator assembles from, plus provenance and an author credit. Applying one
 * copies the structure and nothing else; validating one runs the same engine a
 * manually built exam runs.
 */
export type {
  ExamBlueprint,
  ExamBlueprintApplication,
  ExamBlueprintDraft,
  ExamBlueprintProvenance,
} from './types'
export { applyExamBlueprint, cloneConfig } from './apply'
export type {
  ExamBlueprintIssue,
  ExamBlueprintIssueCode,
  ExamBlueprintIssueSeverity,
  ExamBlueprintValidationOptions,
} from './validate'
export { blueprintCanPublish, resolvedSectionCount, validateExamBlueprint } from './validate'
