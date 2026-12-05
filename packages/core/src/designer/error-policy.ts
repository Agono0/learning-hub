/**
 * Error states in a designed surface (DSG-404).
 *
 * One failing widget never blanks the page: the widget renders a compact card with one sentence, an
 * error code and Retry, keeping its size so the grid does not jump. Automatic retries stop after
 * three attempts with backoff and only manual retry remains. A layout that fails schema validation
 * renders its last known good revision with a banner and an offer to reset. Nothing internal, no
 * stack trace, file path or SQL, ever reaches the card.
 *
 * AS-BUILT: `../errors/index.ts` owns error classification and user-facing copy (`classifyError`,
 * `nextRetryMs`); this module is the surface policy on top, not a second taxonomy.
 */
import { nextRetryMs } from '../errors'

/** Automatic attempts before only manual retry is offered (rule 2). */
export const WIDGET_AUTO_RETRIES = 3
/** The local error log keeps this many rows, newest first (rule 7). */
export const ERROR_LOG_CAP = 200

export interface RetryDecision {
  /** True when another attempt may run without the user pressing anything. */
  automatic: boolean
  /** Delay before that attempt; null when no further attempt is allowed. */
  delayMs: number | null
  /** What the card should offer: a live Retry button or a disabled one with the reason. */
  offer: 'auto-retry' | 'manual-retry'
}

/** Attempt numbers start at 1 for the first failure. */
export function widgetRetryPolicy(attempt: number): RetryDecision {
  if (attempt < WIDGET_AUTO_RETRIES) {
    return { automatic: true, delayMs: nextRetryMs(attempt), offer: 'auto-retry' }
  }
  return { automatic: false, delayMs: null, offer: 'manual-retry' }
}

export interface WidgetErrorInput {
  code: string
  /** Message already classified for a user; internals stay in the log, not here. */
  message: string
  /** Development-only detail, shown behind Details (rule 1). */
  detail?: string
}

export interface WidgetErrorCard {
  message: string
  code: string
  retryLabel: 'retry'
  /** Only present in development builds. */
  detail?: string
}

const INTERNAL_PATTERNS: readonly RegExp[] = [
  /at\s+[\w$.]+\s+\([^)]*:\d+:\d+\)/g,
  /\/(?:[\w.-]+\/)+[\w.-]+\.(?:ts|tsx|js|jsx|mjs|cjs)(?::\d+)*/g,
  /\bSELECT\b[\s\S]*\bFROM\b[^.;]*/gi,
  /\b(?:postgres|mysql|sqlite):\/\/\S+/gi,
]

/** Strip stack frames, file paths and SQL from anything that might reach a user (rule 5). */
export function scrubInternals(text: string): string {
  return INTERNAL_PATTERNS.reduce((out, pattern) => out.replace(pattern, ''), text)
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function widgetErrorCard(
  error: WidgetErrorInput,
  options: { development?: boolean } = {},
): WidgetErrorCard {
  const card: WidgetErrorCard = {
    message: scrubInternals(error.message) || 'This widget could not load.',
    code: error.code,
    retryLabel: 'retry',
  }
  if (options.development && error.detail) card.detail = error.detail
  return card
}

export type LayoutFailureAction = 'render-last-good' | 'render-default' | 'render-current'

export interface LayoutFailurePlan {
  action: LayoutFailureAction
  /** Banner text key; null when nothing is wrong. */
  banner: string | null
  offerReset: boolean
}

/** A layout that fails validation renders the last good revision and offers a reset (rule 3). */
export function layoutFailurePlan(input: {
  parseFailed: boolean
  lastGoodRevision: number | null
}): LayoutFailurePlan {
  if (!input.parseFailed) return { action: 'render-current', banner: null, offerReset: false }
  if (input.lastGoodRevision === null)
    return { action: 'render-default', banner: 'layout.broken.default', offerReset: true }
  return { action: 'render-last-good', banner: 'layout.broken.lastGood', offerReset: true }
}

export interface ErrorLogEntry {
  surface: string
  widgetId: string
  code: string
  message: string
  count: number
  firstAt: number
  lastAt: number
}

/** Repeated failures of one widget group into a single row with a count and first/last time (rule 7). */
export function recordError(
  log: readonly ErrorLogEntry[],
  entry: Omit<ErrorLogEntry, 'count' | 'firstAt' | 'lastAt'>,
  now: number,
): ErrorLogEntry[] {
  const index = log.findIndex(
    (e) => e.surface === entry.surface && e.widgetId === entry.widgetId && e.code === entry.code,
  )
  if (index >= 0) {
    const existing = log[index]
    const merged: ErrorLogEntry = {
      ...existing,
      message: entry.message,
      count: existing.count + 1,
      lastAt: now,
    }
    const rest = log.filter((_, i) => i !== index)
    return [merged, ...rest].slice(0, ERROR_LOG_CAP)
  }
  return [{ ...entry, count: 1, firstAt: now, lastAt: now }, ...log].slice(0, ERROR_LOG_CAP)
}
