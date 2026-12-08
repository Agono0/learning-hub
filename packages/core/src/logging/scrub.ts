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

/**
 * A PEM private key block, from BEGIN to END. It is multi-line, so it needs the dotall flag, and
 * it is redacted before the base64 rule sees it: the body of a key is base64, and leaving the
 * header behind would say exactly what was removed.
 */
const PEM_PRIVATE_KEY =
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g

/**
 * Credential-shaped runs, and the floors behind them.
 *
 * A floor chosen for one token format and blind to another reads as safety without being any, so
 * three rules cover the three shapes this app can actually emit:
 *
 *   - known prefixes at the shorter of the two floors the tree had (16 for `ghp_`-style, 20 for
 *     `github_pat_`): a missed secret is a breach, a stripped word is cosmetic;
 *   - a general run of 20+ characters with mixed case and at least three digits, which is what a
 *     random API key looks like and what `CardScheduleStudio2` (one digit) and `useAppTranslator`
 *     (none) do not;
 *   - a base32 run of 32+ characters, which is a TOTP secret: upper case and 2-7 only, and never
 *     a word in any text this app produces.
 */
const KNOWN_PREFIX_TOKENS = [
  /\bgh[pousr]_[A-Za-z0-9]{16,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
  /\bsk-[A-Za-z0-9]{20,}\b/g,
]
const MIXED_CASE_TOKEN =
  /\b(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*(?:[0-9][A-Za-z0-9]*){3})[A-Za-z0-9]{20,}\b/g
const BASE32_TOKEN = /\b[A-Z2-7]{32,}\b/g

/**
 * Redact credential-shaped runs. Exported so a caller that only wants the token rule (a log line,
 * a URL) does not have to run the whole crash redactor to get it.
 */
export function redactTokenRuns(text: string): string {
  let out = text.replace(PEM_PRIVATE_KEY, '[redacted:private-key]')
  for (const pattern of KNOWN_PREFIX_TOKENS) out = out.replace(pattern, '[redacted:token]')
  out = out.replace(MIXED_CASE_TOKEN, '[redacted:token]')
  out = out.replace(BASE32_TOKEN, '[redacted:token]')
  return out
}

/**
 * Redacts the password in `scheme://user:password@host` in a single linear pass.
 * (The previous regex backtracked quadratically on long inputs.) The userinfo ends at the
 * last `@` inside the authority, which stops at the first `/`, `?`, `#` or whitespace.
 */
export function redactUrlCredentials(text: string): string {
  let out = ''
  let pos = 0
  for (;;) {
    const i = text.indexOf('://', pos)
    if (i < 0) break
    const start = i + 3
    let end = start
    while (end < text.length && !/[\/?#\s]/.test(text[end] as string)) end++
    const authority = text.slice(start, end)
    const at = authority.lastIndexOf('@')
    const colon = authority.indexOf(':')
    if (at > 0 && colon > 0 && colon < at) {
      out += text.slice(pos, start + colon + 1) + '[REDACTED]'
      pos = start + at
    } else {
      out += text.slice(pos, start)
      pos = start
    }
  }
  return out + text.slice(pos)
}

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
  // Base64 first: a long run of one character is content, not a credential, and the token rules
  // below would otherwise claim it as a base32 secret and change a label an existing test asserts.
  let out = text.replace(LONG_BASE64, '[redacted:base64]')
  out = redactUrlCredentials(out)
  out = redactTokenRuns(out)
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

/** ENC-144: the only fields a vault route may log. */
export const SUPPORT_LOG_FIELDS = [
  'route',
  'status',
  'duration',
  'principalId',
  'requestId',
  'envelopeVersion',
  'errorCode',
] as const

export interface SupportLogLine {
  route: string
  status: number
  duration: number
  principalId: string
  requestId: string
  envelopeVersion: number
  errorCode: string
}

/** ENC-144 rule 3: the logger takes the typed object, so an arbitrary object cannot be serialized. */
export function supportLogLine(input: SupportLogLine): SupportLogLine {
  return {
    route: String(input.route),
    status: Math.round(Number(input.status) || 0),
    duration: Math.max(0, Math.round(Number(input.duration) || 0)),
    principalId: String(input.principalId),
    requestId: String(input.requestId),
    envelopeVersion: Math.round(Number(input.envelopeVersion) || 0),
    errorCode: String(input.errorCode),
  }
}

/** ENC-144 rule 4: a scrub step drops anything that looks like base64 of length above 40. */
export const SCRUB_BASE64_MIN_LENGTH = 40

export function scrubSupportLogLine(input: SupportLogLine): {
  line: Partial<SupportLogLine>
  dropped: string[]
} {
  const line: Record<string, unknown> = {}
  const dropped: string[] = []
  const base64 = /^[A-Za-z0-9+/]{41,}={0,2}$/
  for (const [key, value] of Object.entries(supportLogLine(input))) {
    if (typeof value === 'string' && base64.test(value)) {
      dropped.push(key)
      continue
    }
    line[key] = value
  }
  return { line: line as Partial<SupportLogLine>, dropped }
}

/** ENC-144 rule 5: a quarterly review samples two hundred vault log lines. */
export const SUPPORT_LOG_SAMPLE_SIZE = 200

export function reviewSupportLogSample(lines: readonly SupportLogLine[]): {
  sampled: number
  sampleSize: number
  findings: string[]
  passes: boolean
} {
  const sample = lines.slice(0, SUPPORT_LOG_SAMPLE_SIZE)
  const findings: string[] = []
  for (const raw of sample) {
    const { dropped } = scrubSupportLogLine(raw)
    for (const field of dropped) findings.push(`${field}: looks like base64`)
    for (const key of Object.keys(raw)) {
      if (!(SUPPORT_LOG_FIELDS as readonly string[]).includes(key)) {
        findings.push(`${key}: not in the field list`)
      }
    }
  }
  return {
    sampled: sample.length,
    sampleSize: SUPPORT_LOG_SAMPLE_SIZE,
    findings,
    passes: findings.length === 0,
  }
}
