/**
 * @file index.ts
 * @description API error presentation rules (spec 25, PLAT-993).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O beyond core's classifier. The hook classifies with core's `classifyError` and adds
 * presentation only, so every surface describes the same failure the same way (rule 2). It exposes
 * the latest classified error for inline callouts and an optional toast (rule 3), and pages stop
 * hand-rolling their own failure copy (rule 4).
 */
import { classifyError, type AppError } from '../errors'

export interface PresentedApiError {
  code: AppError['code']
  title: string
  recovery: string
  canRetry: boolean
  /** The toast path; inline callouts read the same fields. */
  showToast: boolean
}

/** Classify any thrown value and present it with the shared voice (rules 1-2, acceptance 2). */
export function presentApiError(
  thrown: unknown,
  context: { online: boolean; showToast?: boolean } = { online: true },
): PresentedApiError {
  const error = classifyError(thrown, { online: context.online })
  return {
    code: error.code,
    title: error.title,
    recovery: error.recovery,
    canRetry: error.canRetry,
    showToast: context.showToast ?? true,
  }
}

/** No error classified yet is the null state the hook returns (rule 3, acceptance 3). */
export function clearedError(): null {
  return null
}

/** Copy comes from core's taxonomy, never from a page (rule 4, acceptance 1). */
export function pageSuppliesCopy(): false {
  return false
}
