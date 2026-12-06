/**
 * Error taxonomy — the codes and the shape the UI renders, with no validator
 * attached, so importing the taxonomy does not pull zod into every route that
 * classifies an error.
 */

export const APP_ERROR_CODES = [
  'offline',
  'server',
  'not_found',
  'validation',
  'unauthorized',
  'timeout',
  'storage',
  'rate_limited',
  'conflict',
  'too_large',
  'unknown',
] as const

export type AppErrorCode = (typeof APP_ERROR_CODES)[number]

/** Shape the UI renders (Callout/Toast/Boundary fallback). */
export interface AppError {
  code: AppErrorCode
  /** Short title — one calm sentence, second person. */
  title: string
  /** What the user can do about it, concretely. */
  recovery: string
  /** Whether "Try again" can plausibly fix it. */
  canRetry: boolean
  /** Server-provided detail (for logs / the copy-details affordance). */
  detail?: unknown
}
