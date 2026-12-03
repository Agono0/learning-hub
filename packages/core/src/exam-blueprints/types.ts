/**
 * Exam blueprint documents (spec 24/22 ARE-222).
 *
 * A blueprint is the reusable structure of an exam: its sections, question
 * counts, marks and timing, without the questions. It is deliberately the same
 * shape as the profile config the simulator assembles from, so applying a
 * blueprint can never produce a format the assembly does not understand
 * (ARE-222 rule 2, verified against `ExamProfileConfig` and the exam-sim
 * interfaces). A blueprint carries no questions at all, which is why applying
 * one creates structure only (rule 1).
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamProfileConfig } from '../exam-profiles'

/**
 * Where a blueprint came from (ARE-186). Free text on purpose: the provenance
 * rules land with their own slice, so this records the fact without inventing
 * an enum that slice would have to migrate.
 */
export interface ExamBlueprintProvenance {
  /** `exam` when saved from an exam, `manual` when written from scratch. */
  source: string
  /** The exam or profile it was saved from, when there is one. */
  ref: string | null
}

/** A blueprint as an author writes it, before it has an id. */
export interface ExamBlueprintDraft {
  nameEn: string
  nameAr: string
  /** The assembly structure, exactly the profile config fields (ARE-222 rule 2). */
  config: ExamProfileConfig
  provenance: ExamBlueprintProvenance | null
  /** Author credit line shown when shared (ARE-195); empty is allowed. */
  authorCredit: string
}

/** A stored blueprint. */
export interface ExamBlueprint extends ExamBlueprintDraft {
  id: number
  createdAt: string
  updatedAt: string
  retiredAt: string | null
}

/** The structure one blueprint applies: config only, never questions. */
export interface ExamBlueprintApplication {
  config: ExamProfileConfig
  /** Always empty; named so a caller cannot mistake this for a question copy. */
  questions: readonly never[]
}
