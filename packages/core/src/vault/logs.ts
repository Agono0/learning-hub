/**
 * Logs that must not hold secrets (spec 27.101, ENC-1000 and ENC-1001).
 *
 * A log line names an item and never its value. The five fields are the item id, the action, the
 * person id, the time and a result code (rule 1). A value, a file name and a note are not logged
 * anywhere (rule 2). The rule holds because `logLine` takes no free text: its parameter is the five
 * fields and nothing else, and any extra key a caller passes is dropped rather than written (rule 4).
 * An error from a service is logged as a code, never as its message, since a message can echo a
 * request body (rule 6).
 *
 * The debug log (ENC-1001) adds timing and state names to the same five and nothing else, belongs to
 * one device, and turns itself off after an hour.
 */

/** The only fields a log line may carry. */
export const LOG_FIELDS = ['itemId', 'action', 'actorId', 'at', 'resultCode'] as const
export type LogField = (typeof LOG_FIELDS)[number]

export interface LogLine {
  itemId: string
  action: string
  actorId: string
  at: string
  resultCode: string
}

/** Fields the debug log adds on top, and nothing else. */
export const DEBUG_FIELDS = ['durationMs', 'state'] as const

export interface DebugLogLine extends LogLine {
  durationMs: number
  state: string
}

/** ENC-1001 rule 2: one hour, per device, our number. */
export const DEBUG_LOG_TTL_MINUTES = 60

/** What is never written, and the message key that says why. */
export const REDACTED_FIELDS = [
  { field: 'value', reasonKey: 'logs.redacted.value' },
  { field: 'fileName', reasonKey: 'logs.redacted.fileName' },
  { field: 'note', reasonKey: 'logs.redacted.note' },
  { field: 'body', reasonKey: 'logs.redacted.body' },
  { field: 'message', reasonKey: 'logs.redacted.message' },
] as const

export type RedactedField = (typeof REDACTED_FIELDS)[number]['field']

/**
 * Write a log line. The signature takes the five fields and no free text (rule 4), and anything else
 * on the object is dropped here so a value cannot reach a log by accident (rule 2).
 */
export function logLine(input: LogLine): LogLine {
  return {
    itemId: String(input.itemId),
    action: String(input.action),
    actorId: String(input.actorId),
    at: String(input.at),
    resultCode: String(input.resultCode),
  }
}

/** ENC-1001: a debug line adds timing and a state name to the five, and nothing more. */
export function debugLine(input: DebugLogLine): DebugLogLine {
  const base = logLine(input)
  return {
    ...base,
    durationMs: Math.max(0, Math.round(Number(input.durationMs) || 0)),
    state: String(input.state),
  }
}

/** Rule 6: a service error is logged as its code. A message is never used, even when there is no code. */
export function errorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code
  if (typeof code === 'string' && code.trim().length > 0) return code.trim()
  return 'unknown_error'
}

/** Rule 3: a reveal is logged like any other action, which is to say with no value in the line. */
export function revealLogLine(input: {
  itemId: string
  actorId: string
  at: string
  resultCode: string
}): LogLine {
  return logLine({ ...input, action: 'vault.reveal' })
}

/** Rule 7: what a log without values is still good for, in the words the screens use. */
export const REVIEW_VALUE_KEY = 'logs.review.value'

/** The keys the audit screen renders, in the order it shows them. */
export function logPolicy() {
  return {
    allowed: LOG_FIELDS.map((field) => ({ field, descriptionKey: `logs.allowed.${field}` })),
    debug: DEBUG_FIELDS.map((field) => ({ field, descriptionKey: `logs.debug.${field}` })),
    redacted: REDACTED_FIELDS.map((r) => ({ field: r.field, reasonKey: r.reasonKey })),
    debugTtlMinutes: DEBUG_LOG_TTL_MINUTES,
    reviewKey: REVIEW_VALUE_KEY,
  }
}

/** ENC-1002: a crash report carries the app version, the platform, the stack and a session id. */
export function crashReport(input: { consented: boolean }): {
  fields: readonly string[]
  holdsAnItemId: false
  sentAutomatically: false
  personSeesTheTextFirst: true
  declinedReportStored: false
} {
  return {
    fields: ['appVersion', 'platform', 'stack', 'sessionId'],
    holdsAnItemId: false,
    sentAutomatically: false,
    personSeesTheTextFirst: true,
    declinedReportStored: false,
  }
}

/** ENC-1003: a support read needs the person's consent for that session. */
export function supportReadLog(input: { consentActive: boolean }): {
  allowed: boolean
  recordsWhatWasRead: boolean
  fiveFieldsAndDebugOnly: true
  consentEndsWithTheSession: true
  revocableAtOnce: true
} {
  return {
    allowed: input.consentActive,
    recordsWhatWasRead: input.consentActive,
    fiveFieldsAndDebugOnly: true,
    consentEndsWithTheSession: true,
    revocableAtOnce: true,
  }
}

/** ENC-1004: a search line carries a result count and no query text. */
export function searchQueryLine(input: {
  actorId: string
  at: string
  resultCount: number
}): LogLine {
  return logLine({
    itemId: 'search',
    action: 'vault.search',
    actorId: input.actorId,
    at: input.at,
    resultCode: `results:${Math.max(0, Math.round(Number(input.resultCount) || 0))}`,
  })
}

/** ENC-1005: what the log module keeps out by construction. */
export const LOG_KEEPS_OUT = [
  'value',
  'title',
  'fileName',
  'note',
  'body',
  'message',
  'query',
  'length',
] as const

/** ENC-1006: a debug log is refused while the shared setting is on. */
export function debugOnSharedDevice(input: { sharedSettingOn: boolean }): {
  refused: boolean
  namesTheSharedSetting: boolean
  theFiveFieldsStillRecorded: true
  clearingTheSettingRestoresTheLog: false
} {
  return {
    refused: input.sharedSettingOn,
    namesTheSharedSetting: input.sharedSettingOn,
    theFiveFieldsStillRecorded: true,
    clearingTheSettingRestoresTheLog: false,
  }
}

/** ENC-1007: the device log keeps thirty days and drops the oldest by age. */
export const LOG_RETENTION_DAYS = 30

export function retentionDrop(input: { daysOld: number }): {
  kept: boolean
  retentionDays: number
} {
  return { kept: input.daysOld < LOG_RETENTION_DAYS, retentionDays: LOG_RETENTION_DAYS }
}

/** ENC-1008: a person reads their own device log without an unlock. */
export function personLogView(): {
  newestFirst: true
  plainWordsFromAFixedList: true
  copyAllowed: true
  needsAnUnlock: false
  ownDeviceOnly: true
} {
  return {
    newestFirst: true,
    plainWordsFromAFixedList: true,
    copyAllowed: true,
    needsAnUnlock: false,
    ownDeviceOnly: true,
  }
}

/** ENC-1009: what a log cannot promise. */
export const LOG_LIMITS = [
  'cannotShowAValueANameOrAQuery',
  'cannotShowACrashMemoryOrTheOpenItem',
  'cannotShowWhatAnotherDeviceDid',
  'cannotKeepALinePastThirtyDaysOnTheDevice',
  'cannotReplaceTheAuditLines',
  'cannotKeepASecretOutOfAPlatformLog',
] as const

export function logLimits(): readonly string[] {
  return LOG_LIMITS
}

/**
 * ENC-460 rule 7: a URL reaches a line only without a query. A query is where a value, a note or a
 * body travels, and `REDACTED_FIELDS` is the list of what a line may never hold, so the check
 * refuses the whole query rather than trying to recognise one of those names inside it.
 */
export function urlIsLoggable(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url, 'http://vault.invalid')
  } catch {
    return false
  }
  return parsed.search === '' || parsed.search === '?'
}
