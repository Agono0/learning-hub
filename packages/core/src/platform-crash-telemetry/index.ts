/**
 * @file index.ts
 * @description Crash telemetry proxy rules (spec 25, PLAT-1009).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Reports validate against a platform enum and field bounds that are assumed sane
 * limits rather than measured from clients (rules 1-2). Bodies are read through the capped reader so
 * an oversized report is rejected at the byte level before parsing (rule 3), text is sanitized
 * before anything leaves the worker (rule 4), and the fingerprint is deterministic so the same crash
 * comments on its issue instead of opening another (rule 5).
 */
import { redactCrashText } from '../logging/scrub'

/** The platforms a report may name (rule 1). */
export const CRASH_PLATFORMS = ['android', 'windows', 'web', 'other'] as const
export type CrashPlatform = (typeof CRASH_PLATFORMS)[number]

/** Field bounds in characters: assumed sane limits, not measured from clients (rule 2). */
export const CRASH_FIELD_LIMITS = {
  errorName: 120,
  errorMessage: 2000,
  stack: 16000,
} as const

/** The hard cap on the report body, counted in streamed bytes before decoding (rule 3). */
export const CRASH_BODY_MAX_BYTES = 64 * 1024

export function isCrashPlatform(value: unknown): value is CrashPlatform {
  return typeof value === 'string' && (CRASH_PLATFORMS as readonly string[]).includes(value)
}

/** Sanitization before anything leaves the worker: no secret, no home directory (rule 4). */
export function sanitizeCrashReportText(
  text: string,
  known: { itemIds?: readonly string[]; titles?: readonly string[] } = {},
): string {
  return redactCrashText(text, known)
}

/** Deterministic fingerprint: the same crash maps to the same issue (rule 5, acceptance 2). */
export function crashFingerprint(report: {
  platform: string
  errorName: string
  errorMessage: string
}): string {
  const name = report.errorName.trim().toLowerCase()
  const message = report.errorMessage.trim().split('\n')[0].toLowerCase()
  return `${report.platform}:${name}:${message}`
}

/** Per-IP limiting bounds issue churn without touching other callers (rule 6). */
export function rateLimitAllows(seen: number, max: number): boolean {
  return seen < max
}
