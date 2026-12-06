/**
 * The zod boundary schema for custom FSRS-6 weights, in its own module.
 *
 * Why it is not in `fsrs-optimizer.ts` with the function it wraps: that module is reached from the
 * retention planner, which a settings page imports, and zod is 443 KB of the eager graph. The
 * optimizer itself needs no validator - only the three server handlers that accept weights from a
 * request do - so the schema lives here and `fsrs-optimizer.ts` imports nothing but its own maths.
 */
import { z } from 'zod'
import { parseFsrsWeights } from './fsrs-optimizer'

/** Zod boundary schema for optional custom FSRS-6 weights (array or Anki string). */
export const fsrsWeightsSchema = z
  .union([z.array(z.number()), z.string()])
  .transform((val, ctx) => {
    try {
      return parseFsrsWeights(val)
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : 'Invalid FSRS-6 weights',
      })
      return z.NEVER
    }
  })
