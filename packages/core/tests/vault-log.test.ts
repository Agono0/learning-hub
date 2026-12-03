import { describe, expect, it } from 'vitest'
import {
  CRASH_REPORT_MAX_BYTES,
  LOG_FILE_MAX_BYTES,
  LOG_MAX_FILES,
  LOG_REDACTION_DEFECT_THRESHOLD,
  LOG_RETENTION_DAYS,
  SUPPORT_CASE_FILE_DAYS,
  VAULT_LOG_LIMITS,
  beforeUnlock,
  crashReport,
  exportLog,
  logFields,
  logRetention,
  logVersusHistory,
  redact,
  sharedDeviceLog,
  supportSession,
  vaultLogLimits,
} from '../src/private-vault'

const MIB = 1024 * 1024
const KB = 1024

describe('log limits', () => {
  it('states the six things the local log cannot do', () => {
    expect(vaultLogLimits()).toEqual(VAULT_LOG_LIMITS)
    expect(VAULT_LOG_LIMITS.length).toBe(6)
    expect(VAULT_LOG_LIMITS).toContain('theLogCannotHoldContentByDesign')
  })

  it('returns the same list on every call', () => {
    expect(vaultLogLimits()).toBe(VAULT_LOG_LIMITS)
  })
})

describe('logFields', () => {
  it('allows events, sizes and timings and forbids content and keys', () => {
    const fields = logFields()
    expect(fields.allowed).toContain('eventCode')
    expect(fields.allowed).toContain('size')
    expect(fields.forbidden).toContain('itemTitle')
    expect(fields.forbidden).toContain('key')
    expect(fields.forbidden).toContain('emailAddress')
  })

  it('hashes the workspace id and stores platform errors as codes', () => {
    const fields = logFields()
    expect(fields.workspaceIdIsHashed).toBe(true)
    expect(fields.oneTypedLogger).toBe(true)
    expect(fields.platformErrorsStoredAsCodes).toBe(true)
    expect(fields.urlsWithoutQueryStrings).toBe(true)
  })
})

describe('redact', () => {
  it('carries the length of what it dropped and runs after formatting', () => {
    const filtered = redact({ hits: 2 })
    expect(filtered.dropped).toBe(2)
    expect(filtered.markerCarriesLength).toBe(true)
    expect(filtered.runsAfterFormatting).toBe(true)
    expect(filtered.runsOnExportToo).toBe(true)
  })

  it('lists its rules and never throws', () => {
    const filtered = redact({ hits: 0 })
    expect(filtered.rules).toEqual(['longToken', 'base64Run', 'email', 'urlWithQuery'])
    expect(filtered.throws).toBe(false)
  })

  it('treats more than fifty hits in a session as a defect', () => {
    expect(LOG_REDACTION_DEFECT_THRESHOLD).toBe(50)
    expect(redact({ hits: 50 }).countedAsDefect).toBe(false)
    expect(redact({ hits: 51 }).countedAsDefect).toBe(true)
  })
})

describe('logRetention', () => {
  it('keeps seven days and three files of five mebibytes', () => {
    expect(LOG_RETENTION_DAYS).toBe(7)
    expect(LOG_FILE_MAX_BYTES).toBe(5 * MIB)
    expect(LOG_MAX_FILES).toBe(3)
    const fresh = logRetention({ ageDays: 1, bytes: MIB })
    expect(fresh.ceilingBytes).toBe(15 * MIB)
    expect(fresh.prunedByAge).toBe(false)
    expect(fresh.prunedBySize).toBe(false)
  })

  it('prunes by age and by size', () => {
    expect(logRetention({ ageDays: 8, bytes: 0 }).prunedByAge).toBe(true)
    expect(logRetention({ ageDays: 1, bytes: 16 * MIB }).prunedBySize).toBe(true)
  })

  it('stays out of backups and can be cleared in one action', () => {
    const fresh = logRetention({ ageDays: 0, bytes: 0 })
    expect(fresh.excludedFromBackupsAndSync).toBe(true)
    expect(fresh.clearedInOneAction).toBe(true)
    expect(fresh.clearRecordedAsALine).toBe(true)
  })
})

describe('exportLog', () => {
  it('is a readable text file the person can check first', () => {
    const exported = exportLog({ lines: 120 })
    expect(exported.readableTextFile).toBe(true)
    expect(exported.carries).toEqual(['appVersion', 'platform', 'deviceLabel', 'lines'])
    expect(exported.producedLocally).toBe(true)
    expect(exported.listsWhatIsIncluded).toBe(true)
    expect(exported.showsLineCountAndSize).toBe(true)
  })

  it('filters again on the way out and deletes the file after sharing', () => {
    const exported = exportLog({ lines: 1 })
    expect(exported.filtersAgainOnTheWayOut).toBe(true)
    expect(exported.deletedAfterSharing).toBe(true)
  })
})

describe('crashReport', () => {
  it('carries codes and a symbolised stack and no memory snapshot', () => {
    const report = crashReport({ optedIn: true, automatic: false })
    expect(report.carries).toEqual(['appVersion', 'platform', 'eventCodes', 'symbolisedStack'])
    expect(report.memorySnapshot).toBe(false)
    expect(report.heapDump).toBe(false)
    expect(report.filteredLikeTheLog).toBe(true)
  })

  it('is opt in per device and sends only after review unless automatic was chosen', () => {
    expect(crashReport({ optedIn: false, automatic: true }).optInPerDevice).toBe(false)
    expect(crashReport({ optedIn: false, automatic: true }).sentOnlyAfterReviewOrAutomatic).toBe(
      false,
    )
    expect(crashReport({ optedIn: true, automatic: false }).sentOnlyAfterReviewOrAutomatic).toBe(
      false,
    )
    expect(crashReport({ optedIn: true, automatic: true }).sentOnlyAfterReviewOrAutomatic).toBe(
      true,
    )
  })

  it('is capped and never carries the workspace id', () => {
    const report = crashReport({ optedIn: true, automatic: true })
    expect(CRASH_REPORT_MAX_BYTES).toBe(256 * KB)
    expect(report.maxBytes).toBe(256 * KB)
    expect(report.includesWorkspaceId).toBe(false)
  })
})

describe('supportSession', () => {
  it('has no remote read path and reads only the file the person sent', () => {
    const support = supportSession()
    expect(support.remoteReadPath).toBe(false)
    expect(support.readsTheAttachedFile).toBe(true)
    expect(support.supportSeesTheFileLineCount).toBe(true)
  })

  it('keeps the file ninety days and lets the person ask for less', () => {
    const support = supportSession()
    expect(SUPPORT_CASE_FILE_DAYS).toBe(90)
    expect(support.caseKeepsFileDays).toBe(90)
    expect(support.personCanAskForEarlierDeletion).toBe(true)
    expect(support.addsOnlySessionStartAndEnd).toBe(true)
  })
})

describe('beforeUnlock', () => {
  it('records the start and the unlock outcome without touching the key', () => {
    const early = beforeUnlock({ attempts: 2 })
    expect(early.records).toContain('unlockAttempts')
    expect(early.attemptsAsCountsOnly).toBe(true)
    expect(early.availableBeforeUnlock).toBe(true)
    expect(early.touchesTheVaultKey).toBe(false)
  })

  it('fails silently when the log cannot be written', () => {
    expect(beforeUnlock({ attempts: 0 }).writeFailureIsSilent).toBe(true)
  })
})

describe('logVersusHistory', () => {
  it('keeps the two records apart', () => {
    const both = logVersusHistory({ clearingLog: true })
    expect(both.historyIsChained).toBe(true)
    expect(both.logIsNotEvidence).toBe(true)
    expect(both.historyNotPrunedByTheLogRule).toBe(true)
    expect(both.logNotKeptByHistoryRetention).toBe(true)
  })

  it('keeps the history when the log is cleared and never mixes the exports', () => {
    const both = logVersusHistory({ clearingLog: true })
    expect(both.clearingTheLogKeepsTheHistory).toBe(true)
    expect(both.exportsNeverIncludeTheOther).toBe(true)
    expect(both.differenceStatedInBothPlaces).toBe(true)
  })
})

describe('sharedDeviceLog', () => {
  it('namespaces the log per account with its own salt', () => {
    const log = sharedDeviceLog({ accountId: 'acct-1' })
    expect(log.namespacedPerAccount).toBe(true)
    expect(log.otherAccountReadsIt).toBe(false)
    expect(log.saltsArePerAccount).toBe(true)
  })

  it('clears and exports only the current account and stops on a switch', () => {
    const log = sharedDeviceLog({ accountId: 'acct-1' })
    expect(log.clearAffectsCurrentAccountOnly).toBe(true)
    expect(log.exportIsCurrentAccountOnly).toBe(true)
    expect(log.switchStopsTheFirstAccount).toBe(true)
    expect(log.deviceLevelRetentionIsDeviceLevel).toBe(true)
  })
})
