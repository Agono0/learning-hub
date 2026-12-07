/**
 * Schemas for `correction-crucible` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */
import { predictedCorrectionProbability } from './correction-crucible'

export interface CorrectionTrial {
  /** Positive integer row id, when the trial is already stored. */
  cardId?: number
  /** Confidence attached to the ORIGINAL erroneous response (0 to 1) */
  initialConfidence: number
  /** Whether the retest corrected the error */
  wasCorrected: boolean
  /** Confidence on the corrected retest, when available */
  retestConfidence?: number
  /** Milliseconds from feedback reveal to the next retrieval attempt */
  correctionLatencyMs?: number
}

/** A relearning-priority candidate built from an armed (uncorrected) miss. */

export interface RelearnCandidate {
  cardId: number
  /** Confidence attached to the original error (0-1) */
  errorConfidence: number
  /** FSRS stability in days */
  stability: number
  /** FSRS difficulty 1-10 */
  difficulty: number
  /** Whether a prior retest already corrected the error (the schema defaulted this to false) */
  wasAlreadyCorrected: boolean
}

/** A relearning-priority item — the FSRS bridge output of the crucible. */

export interface RelearnPriorityItem {
  cardId: number
  rationale: string
  /** 0 (deprioritized) to 100 (drop-everything) hypercorrection priority */
  priority: number
  errorConfidence: number
  predictedCorrectionProbability: number
  wasAlreadyCorrected: boolean
}

/** Binary stored confidence (revlog.confidence): 0 uncertain / 1 confident. */
