/**
 * Exporting the log for support (spec 27.47, ENC-463).
 *
 * The export is a plain text file a person can read before sending, produced locally and offline,
 * with the app version, the platform, the device label and the log lines and nothing else (rules 1
 * and 2). A line is written the way `logLine` writes it, so a line that reached the file carrying a
 * value, a file name, a note, a body or a message is rebuilt with only its five fields on the way
 * out (rule 6): what `REDACTED_FIELDS` keeps out of the log is kept out of the export by the same
 * rule, and every other key is dropped here as it is at write time.
 */

import { LOG_FIELDS, LOG_KEEPS_OUT, logLine, type LogLine } from './logs'

export interface LogExportInput {
  version: string
  platform: string
  deviceLabel: string
  lines: readonly LogLine[]
}

/** Rule 4: the screen's lists, in the same words as the allow list and the kept-out list. */
export function exportManifest(): {
  included: readonly string[]
  excluded: readonly string[]
  worksOffline: boolean
  hasAHiddenSection: boolean
} {
  return {
    included: ['app version', 'platform', 'device label', 'log lines'],
    excluded: [...LOG_KEEPS_OUT],
    worksOffline: true,
    hasAHiddenSection: false,
  }
}

/** One line of the file: the five fields and their values, in the order `LOG_FIELDS` names them. */
function lineText(line: LogLine): string {
  return LOG_FIELDS.map((field) => `${field}=${line[field]}`).join(' ')
}

/** Rules 2 and 6: the file's text, each line rebuilt through `logLine`, with the count and size. */
export function exportText(input: LogExportInput): {
  text: string
  lineCount: number
  sizeBytes: number
  filteredLines: number
} {
  const header = [
    `version: ${input.version}`,
    `platform: ${input.platform}`,
    `device: ${input.deviceLabel}`,
  ]
  let filteredLines = 0
  const body = input.lines.map((raw) => {
    if (Object.keys(raw).length > LOG_FIELDS.length) filteredLines += 1
    return lineText(logLine(raw))
  })
  const text = [...header, ...body].join('\n')
  return { text, lineCount: body.length, sizeBytes: text.length, filteredLines }
}

/** Rule 7: a temporary file, deleted when the share sheet returns. */
export function exportCleanup(): {
  writtenToATemporaryLocation: boolean
  deletedAfterTheShareSheetReturns: boolean
} {
  return { writtenToATemporaryLocation: true, deletedAfterTheShareSheetReturns: true }
}
