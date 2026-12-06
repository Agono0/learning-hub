/**
 * Schemas for `index` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */
import { z } from 'zod'

export const judgmentOfLearningSchema = z.object({
  cardId: z.number().int().positive().optional(),
  /** Subjective probability of correct retrieval reported before answer reveal (0 to 1) */
  confidence: z.number().min(0).max(1),
  /** Actual empirical retrieval outcome: 1 = correct / recalled, 0 = lapse / failed */
  outcome: z.number().min(0).max(1),
  /** Response latency in milliseconds */
  latencyMs: z.number().min(0).optional(),
})

export type JudgmentOfLearning = z.infer<typeof judgmentOfLearningSchema>

export const metacognitiveReportSchema = z.object({
  /** Glenn Brier (1950) calibration quadratic score: 0 = perfect forecast, 1 = maximum error */
  brierScore: z.number().min(0).max(1),
  /** Mean subjective confidence minus mean actual accuracy: > 0 = overconfident, < 0 = underconfident */
  bias: z.number().min(-1).max(1),
  /** Qualitative metacognitive alignment status */
  status: z.enum([
    'expertly_calibrated',
    'mild_overconfidence',
    'fluency_illusion',
    'underconfident',
  ]),
  /** Desirable difficulty recommendation to optimize learning friction (Bjork 2011) */
  difficultyAdjustment: z.enum([
    'escalate_to_free_production',
    'maintain_standard_spacing',
    'support_with_cues',
  ]),
  /** Actionable learning science guidance text */
  guidance: z.string(),
  /**
   * The catalog key for `guidance`, so a screen says it in the reader's language. The key is chosen
   * where the sentence is chosen: `status` alone cannot select it, because the empty cohort and the
   * well-calibrated cohort share a status and not a sentence.
   */
  guidanceKey: z.string(),
  /** Total judgments analyzed in this cohort */
  sampleSize: z.number().int().min(0),
  /** Average accuracy across evaluated trials */
  accuracy: z.number().min(0).max(1),
  /** Average confidence across evaluated trials */
  averageConfidence: z.number().min(0).max(1),
})

export type MetacognitiveReport = z.infer<typeof metacognitiveReportSchema>

/**
 * Calculates the mean Brier score across predictions:
 * B = (1 / N) * sum((confidence_i - outcome_i)^2)
 */
