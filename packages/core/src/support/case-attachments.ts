/**
 * Logs and a support session (spec 27.47, ENC-465).
 *
 * Support reads the log file the person chose to send, under the normal case permissions. There is no
 * endpoint that returns a device's log and no remote read path. The case keeps the file for ninety
 * days, never stores an excerpt beside it, and a session adds only a start and an end line.
 */

export const CASE_ATTACHMENT_RETENTION_DAYS = 90

/** ENC-465 rules 1 and 2: how a log reaches support. */
export function caseAttachment(): {
  remoteReadPathExists: false
  readFromTheCaseFile: true
  lineCountShownToThePerson: true
  excerptStoredSeparately: false
} {
  return {
    remoteReadPathExists: false,
    readFromTheCaseFile: true,
    lineCountShownToThePerson: true,
    excerptStoredSeparately: false,
  }
}

/** ENC-465 rule 3 and 4: retention, and a person's earlier deletion. */
export function retention(input: { daysSinceUpload: number; personAskedToDelete: boolean }): {
  kept: boolean
  deleted: boolean
  retentionDays: number
  deletionRecorded: boolean
  caseSaysHowLong: true
} {
  const expired = input.daysSinceUpload >= CASE_ATTACHMENT_RETENTION_DAYS
  return {
    kept: !expired && !input.personAskedToDelete,
    deleted: expired || input.personAskedToDelete,
    retentionDays: CASE_ATTACHMENT_RETENTION_DAYS,
    deletionRecorded: expired || input.personAskedToDelete,
    caseSaysHowLong: true,
  }
}

/** ENC-465 rule 6: a session writes a start and an end line and nothing per action. */
export function sessionLines(): {
  lines: readonly string[]
  perActionLines: 0
  changesTheLogContents: false
} {
  return {
    lines: ['support.session.start', 'support.session.end'],
    perActionLines: 0,
    changesTheLogContents: false,
  }
}
