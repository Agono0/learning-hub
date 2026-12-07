/**
 * Validator for a UiError read back from untrusted storage (e.g. persisted
 * logs). Split from `./index` so the classification helpers stay zod-free.
 */
import { APP_ERROR_CODES, type AppError } from './codes'

const KNOWN_CODES: ReadonlySet<string> = new Set(APP_ERROR_CODES)

/**
 * Parse + harden a UiError from untrusted storage (e.g. persisted logs).
 *
 * This was `appErrorSchema.safeParse(raw)`. The checks are the schema's checks:
 * a known `code`, non-empty `title` and `recovery`, a boolean `canRetry`, and an
 * optional `detail` of any type. Unknown keys are dropped exactly as the object
 * schema dropped them, so a stored record cannot smuggle extra fields through.
 */
export function parseAppError(raw: unknown): AppError | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (typeof r.code !== 'string' || !KNOWN_CODES.has(r.code)) return null
  if (typeof r.title !== 'string' || r.title.length < 1) return null
  if (typeof r.recovery !== 'string' || r.recovery.length < 1) return null
  if (typeof r.canRetry !== 'boolean') return null
  const out: AppError = {
    code: r.code as AppError['code'],
    title: r.title,
    recovery: r.recovery,
    canRetry: r.canRetry,
  }
  if ('detail' in r) out.detail = r.detail
  return out
}
