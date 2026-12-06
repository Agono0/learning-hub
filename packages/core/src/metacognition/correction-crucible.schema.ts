/**
 * Schemas for `correction-crucible` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */
import { z } from 'zod'
import { predictedCorrectionProbability } from './correction-crucible'

export const correctionTrialSchema = z.object({
  cardId: z.number().int().positive().optional(),
  /** Confidence attached to the ORIGINAL erroneous response (0 to 1) */
  initialConfidence: z.number().min(0).max(1),
  /** Whether the retest corrected the error */
  wasCorrected: z.boolean(),
  /** Confidence on the corrected retest, when available */
  retestConfidence: z.number().min(0).max(1).optional(),
  /** Milliseconds from feedback reveal to the next retrieval attempt */
  correctionLatencyMs: z.number().min(0).optional(),
})

export type CorrectionTrial = z.infer<typeof correctionTrialSchema>

/** A relearning-priority candidate built from an armed (uncorrected) miss. */

export const relearnCandidateSchema = z.object({
  cardId: z.number().int().positive(),
  /** Confidence attached to the original error (0–1) */
  errorConfidence: z.number().min(0).max(1),
  /** FSRS stability in days */
  stability: z.number().min(0),
  /** FSRS difficulty 1–10 */
  difficulty: z.number().min(1).max(10),
  /** Whether a prior retest already corrected the error */
  wasAlreadyCorrected: z.boolean().default(false),
})

export type RelearnCandidate = z.infer<typeof relearnCandidateSchema>

/** A relearning-priority item — the FSRS bridge output of the crucible. */

export const relearnPrioritySchema = z.object({
  cardId: z.number().int().positive(),
  rationale: z.string(),
  /** 0 (deprioritized) … 100 (drop-everything) hypercorrection priority */
  priority: z.number().min(0).max(100),
  errorConfidence: z.number().min(0).max(1),
  predictedCorrectionProbability: z.number().min(0).max(1),
  wasAlreadyCorrected: z.boolean(),
})

export type RelearnPriorityItem = z.infer<typeof relearnPrioritySchema>

/** Binary stored confidence (revlog.confidence): 0 uncertain / 1 confident. */
