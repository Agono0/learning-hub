/**
 * The log the vault keeps (spec 27.47, ENC-460..469).
 *
 * The local log holds events, codes, sizes and timings, and never content,
 * titles, names or keys. It is written through one typed logger, filtered again
 * at the edge, kept for seven days under a size cap, and exported by the person
 * rather than pulled by support. It is not the tamper evident history and does
 * not stand in for it. Nothing here writes a file: callers report what the
 * logger accepted and what the filter dropped.
 */

export const LOG_RETENTION_DAYS = 7
export const LOG_FILE_MAX_BYTES = 5 * 1024 * 1024
export const LOG_MAX_FILES = 3
export const LOG_REDACTION_DEFECT_THRESHOLD = 50
export const CRASH_REPORT_MAX_BYTES = 256 * 1024
export const SUPPORT_CASE_FILE_DAYS = 90

export const VAULT_LOG_LIMITS = [
  'theLogIsNotARecordOfWhatHappenedToItems',
  'theLogIsNotTamperProofOnADeviceAPersonCanEdit',
  'theLogCannotExplainAFaultOlderThanSevenDays',
  'theLogCannotBePulledRemotely',
  'theLogCannotProveThatAPersonDidOrDidNotDoSomething',
  'theLogCannotHoldContentByDesign',
] as const

export function vaultLogLimits(): readonly string[] {
  return VAULT_LOG_LIMITS
}

/** ENC-460: the allowed fields, and the ones that must never appear. */
export function logFields(): {
  allowed: readonly string[]
  forbidden: readonly string[]
  workspaceIdIsHashed: true
  oneTypedLogger: true
  platformErrorsStoredAsCodes: true
  urlsWithoutQueryStrings: true
} {
  return {
    allowed: ['timestamp', 'eventCode', 'size', 'duration', 'stateName', 'workspaceHash'],
    forbidden: [
      'itemTitle',
      'body',
      'comment',
      'fileName',
      'personName',
      'emailAddress',
      'key',
      'pin',
      'recordValue',
    ],
    workspaceIdIsHashed: true,
    oneTypedLogger: true,
    platformErrorsStoredAsCodes: true,
    urlsWithoutQueryStrings: true,
  }
}

/** ENC-461: the edge filter, and what it costs when it fires often. */
export function redact(input: { hits: number }): {
  rules: readonly string[]
  markerCarriesLength: true
  runsAfterFormatting: true
  dropped: number
  countedAsDefect: boolean
  throws: false
  runsOnExportToo: true
} {
  return {
    rules: ['longToken', 'base64Run', 'email', 'urlWithQuery'],
    markerCarriesLength: true,
    runsAfterFormatting: true,
    dropped: input.hits,
    countedAsDefect: input.hits > LOG_REDACTION_DEFECT_THRESHOLD,
    throws: false,
    runsOnExportToo: true,
  }
}

/** ENC-462: seven days, three files, and a clear action that records itself. */
export function logRetention(input: { ageDays: number; bytes: number }): {
  retentionDays: number
  fileMaxBytes: number
  maxFiles: number
  ceilingBytes: number
  prunedByAge: boolean
  prunedBySize: boolean
  excludedFromBackupsAndSync: true
  clearedInOneAction: true
  clearRecordedAsALine: true
} {
  return {
    retentionDays: LOG_RETENTION_DAYS,
    fileMaxBytes: LOG_FILE_MAX_BYTES,
    maxFiles: LOG_MAX_FILES,
    ceilingBytes: LOG_FILE_MAX_BYTES * LOG_MAX_FILES,
    prunedByAge: input.ageDays > LOG_RETENTION_DAYS,
    prunedBySize: input.bytes > LOG_FILE_MAX_BYTES * LOG_MAX_FILES,
    excludedFromBackupsAndSync: true,
    clearedInOneAction: true,
    clearRecordedAsALine: true,
  }
}

/** ENC-463: the person exports the log themselves and can read it first. */
export function exportLog(input: { lines: number }): {
  readableTextFile: true
  carries: readonly string[]
  producedLocally: true
  listsWhatIsIncluded: true
  showsLineCountAndSize: boolean
  filtersAgainOnTheWayOut: true
  deletedAfterSharing: true
} {
  return {
    readableTextFile: true,
    carries: ['appVersion', 'platform', 'deviceLabel', 'lines'],
    producedLocally: true,
    listsWhatIsIncluded: true,
    showsLineCountAndSize: input.lines > 0,
    filtersAgainOnTheWayOut: true,
    deletedAfterSharing: true,
  }
}

/** ENC-464: a crash report carries the same fields and no memory snapshot. */
export function crashReport(input: { optedIn: boolean; automatic: boolean }): {
  carries: readonly string[]
  memorySnapshot: false
  heapDump: false
  optInPerDevice: boolean
  sentOnlyAfterReviewOrAutomatic: boolean
  filteredLikeTheLog: true
  maxBytes: number
  includesWorkspaceId: false
} {
  return {
    carries: ['appVersion', 'platform', 'eventCodes', 'symbolisedStack'],
    memorySnapshot: false,
    heapDump: false,
    optInPerDevice: input.optedIn,
    sentOnlyAfterReviewOrAutomatic: input.optedIn && input.automatic,
    filteredLikeTheLog: true,
    maxBytes: CRASH_REPORT_MAX_BYTES,
    includesWorkspaceId: false,
  }
}

/** ENC-465: support reads the file the person sent and cannot pull a log. */
export function supportSession(): {
  remoteReadPath: false
  readsTheAttachedFile: true
  caseKeepsFileDays: number
  personCanAskForEarlierDeletion: true
  supportSeesTheFileLineCount: true
  addsOnlySessionStartAndEnd: true
} {
  return {
    remoteReadPath: false,
    readsTheAttachedFile: true,
    caseKeepsFileDays: SUPPORT_CASE_FILE_DAYS,
    personCanAskForEarlierDeletion: true,
    supportSeesTheFileLineCount: true,
    addsOnlySessionStartAndEnd: true,
  }
}

/** ENC-466: the lines written before unlock, and why they are safe. */
export function beforeUnlock(input: { attempts: number }): {
  records: readonly string[]
  attemptsAsCountsOnly: true
  availableBeforeUnlock: true
  touchesTheVaultKey: false
  writeFailureIsSilent: boolean
} {
  return {
    records: ['start', 'keyStoreAvailability', 'ceremonyState', 'unlockAttempts', 'unlockOutcome'],
    attemptsAsCountsOnly: true,
    availableBeforeUnlock: true,
    touchesTheVaultKey: false,
    writeFailureIsSilent: input.attempts >= 0,
  }
}

/** ENC-467: the log and the tamper evident history are different records. */
export function logVersusHistory(input: { clearingLog: boolean }): {
  historyIsChained: true
  logIsNotEvidence: true
  historyNotPrunedByTheLogRule: true
  logNotKeptByHistoryRetention: true
  clearingTheLogKeepsTheHistory: boolean
  exportsNeverIncludeTheOther: true
  differenceStatedInBothPlaces: true
} {
  return {
    historyIsChained: true,
    logIsNotEvidence: true,
    historyNotPrunedByTheLogRule: true,
    logNotKeptByHistoryRetention: true,
    clearingTheLogKeepsTheHistory: input.clearingLog,
    exportsNeverIncludeTheOther: true,
    differenceStatedInBothPlaces: true,
  }
}

/** ENC-468: one log per account, with a per account hash salt. */
export function sharedDeviceLog(input: { accountId: string }): {
  namespacedPerAccount: true
  otherAccountReadsIt: false
  clearAffectsCurrentAccountOnly: true
  exportIsCurrentAccountOnly: true
  switchStopsTheFirstAccount: true
  saltsArePerAccount: true
  deviceLevelRetentionIsDeviceLevel: true
} {
  return {
    namespacedPerAccount: true,
    otherAccountReadsIt: false,
    clearAffectsCurrentAccountOnly: true,
    exportIsCurrentAccountOnly: true,
    switchStopsTheFirstAccount: true,
    saltsArePerAccount: true,
    deviceLevelRetentionIsDeviceLevel: true,
  }
}
