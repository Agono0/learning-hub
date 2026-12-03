/**
 * No plaintext in error and telemetry paths (spec 27.17, ENC-164).
 *
 * Telemetry, crash reports, performance traces and analytics are four separate ways content can leave
 * a device, so they are checked as a group (rule 1). A trace records span names and durations only and
 * never a payload (rule 2). A crash report is redacted against a fixed list: item ids, titles and any
 * base64 run longer than forty characters (rule 3). An analytics event for a vault action carries the
 * action name and no item id (rule 4). The quarterly review samples one trace, one crash report and
 * fifty analytics events (rule 5), and a failure there means a fix and a re-sample of the same size
 * (rule 6).
 */

/** Rule 3: what a crash report must not carry, beyond the keys it never had. */
export const CRASH_REDACTION_RULES = [
  { field: 'itemId', key: 'telemetry.redact.itemId' },
  { field: 'title', key: 'telemetry.redact.title' },
  { field: 'longBase64', key: 'telemetry.redact.longBase64' },
  { field: 'email', key: 'telemetry.redact.email' },
  { field: 'queryUrl', key: 'telemetry.redact.queryUrl' },
] as const

/** A base64 or base64url run long enough to be content rather than an id. */
const LONG_BASE64 = /[A-Za-z0-9+/_-]{41,}={0,2}/g

/** An email address: a local part, an at sign and a host. */
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g

/** A URL or a path that carries a query, which is where a token or a value travels. */
const QUERY_URL = /(?:[A-Za-z][A-Za-z0-9+.-]*:\/\/|\/)[^\s()'"<>]*\?[^\s()'"<>]*/g

/** Rule 2: a span is a name and a duration, and nothing else. */
export interface TraceSpan {
  name: string
  durationMs: number
}

export function traceSpan(name: string, durationMs: number): TraceSpan {
  return { name: String(name).slice(0, 120), durationMs: Math.max(0, Math.round(durationMs)) }
}

/** Rule 4: an analytics event for a vault action is the action name, with no item id. */
export function vaultAnalyticsEvent(action: string): { action: string } {
  return { action: String(action).slice(0, 80) }
}

/**
 * Rule 3: redact a crash report's text. A long base64 run and a known item id or title become a
 * placeholder; everything else is left as it was, so the stack stays readable.
 */
export function redactCrashText(
  text: string,
  known: { itemIds?: readonly string[]; titles?: readonly string[] } = {},
): string {
  let out = text.replace(LONG_BASE64, '[redacted:base64]')
  out = out.replace(QUERY_URL, '[redacted:url]')
  out = out.replace(EMAIL, '[redacted:email]')
  for (const id of known.itemIds ?? []) {
    if (id.length >= 6) out = out.split(id).join('[redacted:id]')
  }
  for (const title of known.titles ?? []) {
    if (title.length >= 3) out = out.split(title).join('[redacted:title]')
  }
  return out
}

/** Rule 5: the quarterly sample, and rule 6: a failure re-samples the same size. */
export const QUARTERLY_SAMPLE = { traces: 1, crashReports: 1, analyticsEvents: 50 } as const

export interface SampleResult {
  traces: readonly TraceSpan[]
  crashReports: readonly string[]
  analyticsEvents: readonly { action: string }[]
}

export interface SampleFinding {
  path: 'trace' | 'crash' | 'analytics'
  reason: string
}

/**
 * Rule 5 and rule 6: check one sample against the allowed fields. An empty list means the sample
 * passed; anything else is the fix list for this quarter, and the same sizes are sampled again.
 */
export function reviewSample(sample: SampleResult): SampleFinding[] {
  const findings: SampleFinding[] = []
  for (const span of sample.traces) {
    const keys = Object.keys(span)
    if (keys.some((key) => key !== 'name' && key !== 'durationMs'))
      findings.push({ path: 'trace', reason: 'a span carried more than a name and a duration' })
  }
  for (const report of sample.crashReports) {
    if (LONG_BASE64.test(report)) {
      findings.push({ path: 'crash', reason: 'a crash report held a long base64 run' })
      LONG_BASE64.lastIndex = 0
    }
  }
  for (const event of sample.analyticsEvents) {
    if (Object.keys(event).some((key) => key !== 'action'))
      findings.push({ path: 'analytics', reason: 'an analytics event carried more than an action' })
  }
  return findings
}
