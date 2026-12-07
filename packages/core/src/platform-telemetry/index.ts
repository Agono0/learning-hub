/**
 * @file index.ts
 * @description Client crash telemetry rules (spec 25, PLAT-964).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Privacy comes before diagnostics value: text is sanitized before it leaves the
 * device (rule 1), a repeated failure inside the deduplication window sends nothing (rule 2),
 * the payload shape is fixed and carries no user identifier (rule 4), and reporting is
 * fire-and-forget so a failing endpoint never affects the app (rule 6).
 */
import { redactCrashText, redactUrlCredentials } from '../logging/scrub'

/** The proxy path crash reports go to (rule 3). */
export const CRASH_ENDPOINT = '/api/v1/telemetry/crash'

/** A crash loop cannot flood the network inside this window (rule 2). */
export const CRASH_DEDUPE_WINDOW_MS = 60_000

/** Platform values come from the device mapping, never a free-form string (rule 5). */
export const CRASH_PLATFORMS = ['android', 'windows', 'web', 'other'] as const
export type CrashPlatform = (typeof CRASH_PLATFORMS)[number]

/** The fixed payload shape sent to the proxy (rule 4). */
export interface CrashReportPayload {
  errorName: string
  errorMessage: string
  stack?: string
  component?: string
  appVersion: string
  platform: CrashPlatform
  deviceAbi?: string
  breadcrumbs?: Array<Record<string, unknown>>
  timestamp: number
}

/** The only fields a report may carry; the payload audit reads this list (rule 4). */
export const CRASH_PAYLOAD_FIELDS = [
  'errorName',
  'errorMessage',
  'stack',
  'component',
  'appVersion',
  'platform',
  'deviceAbi',
  'breadcrumbs',
  'timestamp',
] as const

/** Fingerprint for deduplication: name, message and component (rule 2). */
export function crashFingerprint(
  errorName: string,
  errorMessage: string,
  component?: string,
): string {
  return `${errorName}::${errorMessage}::${component ?? ''}`
}

/** Whether a report is sent at all, given the in-memory cache of last-sent times (rule 2). */
export function shouldReportCrash(
  lastReportedAt: number | undefined,
  now: number,
  windowMs: number = CRASH_DEDUPE_WINDOW_MS,
): boolean {
  if (lastReportedAt === undefined) return true
  return now - lastReportedAt >= windowMs
}

/** Cache entries older than the window are dropped on the next report (rule 2). */
export function prunableFingerprints(
  cache: ReadonlyMap<string, number>,
  now: number,
  windowMs: number = CRASH_DEDUPE_WINDOW_MS,
): string[] {
  const stale: string[] = []
  for (const [key, at] of cache) {
    if (now - at >= windowMs) stale.push(key)
  }
  return stale
}

const SECRET_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/gh[pousr]_[A-Za-z0-9_]{20,}/g, '[REDACTED_GH_TOKEN]'],
  [/github_pat_[A-Za-z0-9_]{20,}/g, '[REDACTED_GH_TOKEN]'],
  [/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED_TOKEN]'],
  [
    /(password|passwd|secret[_\w]*|api_?key|access_?token|auth_?token)\s*([:=])\s*["']?[^\s,"']+["']?/gi,
    '$1$2[REDACTED]',
  ],
  [/[A-Za-z]:\\Users\\[^\\]+\\/gi, 'C:\\Users\\[USER]\\'],
  [/\/home\/[^/]+\//gi, '/home/[USER]/'],
  [/\/Users\/[^/]+\//gi, '/Users/[USER]/'],
]

/** Strip credentials and user paths from a string (rule 1). */
export function stripCrashSecrets(text: string): string {
  let out = text
  for (const [pattern, replacement] of SECRET_PATTERNS) {
    out = out.replace(pattern, replacement)
  }
  // URL userinfo is a scanner, not a regex: the pattern it replaced backtracked quadratically on
  // long input, and core owns the linear one.
  return redactUrlCredentials(out)
}

/** Sanitize a report's text: secrets first, then core's known-item redaction (rule 1). */
export function sanitizeCrashText(
  text: string,
  known: { itemIds?: readonly string[]; titles?: readonly string[] } = {},
): string {
  return redactCrashText(stripCrashSecrets(text), known)
}

/** A platform value is one of the four, or the report is not sent (rule 5). */
export function crashPlatform(value: string): CrashPlatform | null {
  return (CRASH_PLATFORMS as readonly string[]).includes(value) ? (value as CrashPlatform) : null
}

/**
 * A platform for a report that is going to be sent anyway: anything unrecognised becomes `other`.
 *
 * `crashPlatform` is the strict read, for deciding whether to send at all. This is the forgiving
 * one, for a report that has already been built: a dropped report is never the fallback.
 */
export function crashPlatformOrOther(value: string | undefined): CrashPlatform {
  return crashPlatform(value ?? '') ?? 'other'
}

/** Sanitize every string in a context object, one level of nesting deep (rule 1). */
export function sanitizeContext(data: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      sanitized[key] = stripCrashSecrets(value)
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeContext(value as Record<string, unknown>)
    } else {
      sanitized[key] = value
    }
  }
  return sanitized
}

/** Reporting never retries and never blocks the app (rule 6). */
export interface ReportDeliveryContract {
  retries: false
  blocksApp: false
}

export function reportDeliveryContract(): ReportDeliveryContract {
  return { retries: false, blocksApp: false }
}
