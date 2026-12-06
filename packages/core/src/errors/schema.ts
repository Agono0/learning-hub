/**
 * Validator for a UiError read back from untrusted storage (e.g. persisted
 * logs). Split from `./index` so the classification helpers stay zod-free.
 */
import { z } from 'zod'
import { APP_ERROR_CODES, type AppError } from './codes'

export const appErrorSchema = z.object({
  code: z.enum(APP_ERROR_CODES),
  title: z.string().min(1),
  recovery: z.string().min(1),
  canRetry: z.boolean(),
  detail: z.unknown().optional(),
})


/** Parse + harden a UiError from untrusted storage (e.g. persisted logs). */
export function parseAppError(raw: unknown): AppError | null {
  const parsed = appErrorSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}
