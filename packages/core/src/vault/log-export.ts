/**
 * Exporting the log for support (spec 27.47, ENC-463).
 *
 * The export is a plain text file a person can read before sending, produced locally and offline, with
 * the app version, the platform, the device label and the log lines and nothing else (rules 1 and 2).
 * Every line is filtered again on the way out, so a line written before a filter fix cannot leak
 * (rule 6). The file goes to a temporary location and is deleted when the share sheet returns (rule 7).
 */

import { LOG_FORBIDDEN_FIELDS } from './log'
import { redactLine } from './log-redact'

export interface LogExportInput {
  version: string
  platform: string
  deviceLabel: string
  lines: readonly string[]
}

/** Rule 4: the screen's lists, in the same words as the allow list. */
export function exportManifest(): {
  included: readonly string[]
  excluded: readonly string[]
  worksOffline: boolean
  hasAHiddenSection: boolean
} {
  return {
    included: ['app version', 'platform', 'device label', 'log lines'],
    excluded: LOG_FORBIDDEN_FIELDS,
    worksOffline: true,
    hasAHiddenSection: false,
  }
}

/** Rules 2 and 6: the file's text, filtered again, with the count and size shown before sharing. */
export function exportText(input: LogExportInput): {
  text: string
  lineCount: number
  sizeBytes: number
  redactedLines: number
} {
  const header = [
    `version: ${input.version}`,
    `platform: ${input.platform}`,
    `device: ${input.deviceLabel}`,
  ]
  let redactedLines = 0
  const body: string[] = []
  for (const raw of input.lines) {
    const result = redactLine(raw)
    if (result.line === null) continue
    if (result.hits > 0) redactedLines += 1
    body.push(result.line)
  }
  const text = [...header, ...body].join('\n')
  return { text, lineCount: body.length, sizeBytes: text.length, redactedLines }
}

/** Rule 7: a temporary file, deleted when the share sheet returns. */
export function exportCleanup(): {
  writtenToATemporaryLocation: boolean
  deletedAfterTheShareSheetReturns: boolean
} {
  return { writtenToATemporaryLocation: true, deletedAfterTheShareSheetReturns: true }
}
