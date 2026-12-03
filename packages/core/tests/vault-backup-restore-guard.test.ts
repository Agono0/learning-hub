import { describe, expect, it } from 'vitest'
import {
  RESTORE_BATCH_SIZE,
  RESTORE_LIMITS,
  RESTORE_REPORT_DAYS,
  crossAccountRestore,
  restoreComparison,
  restoreJob,
  restoreLimits,
  restoreMark,
  restoreOlderEpoch,
  restoreRefusals,
  restoreSummary,
  restoreVersusPendingWrite,
  restoreWithoutEnrolment,
} from '../src/private-vault'

describe('restore limits', () => {
  it('states the six things a restore cannot promise', () => {
    expect(restoreLimits()).toEqual(RESTORE_LIMITS)
    expect(RESTORE_LIMITS.length).toBe(6)
    expect(RESTORE_LIMITS).toContain('cannotMoveContentBetweenAccounts')
  })

  it('returns the same list on every call', () => {
    expect(restoreLimits()).toBe(RESTORE_LIMITS)
  })
})

describe('restoreComparison', () => {
  it('reports restore, skip and deleted since before writing anything', () => {
    const comparison = restoreComparison({
      itemsNewerThanTheService: 5,
      itemsOlder: 3,
      deletedSince: 2,
      cancelledBeforeTheWrite: false,
    })
    expect(comparison.report).toEqual({ restore: 5, skip: 3, deletedSince: 2 })
    expect(comparison.writtenBeforeTheComparisonFinishes).toBe(false)
    expect(comparison.compares).toContain('epochs')
  })

  it('changes no local state on a cancel and keeps the report for thirty days', () => {
    const cancelled = restoreComparison({
      itemsNewerThanTheService: 1,
      itemsOlder: 1,
      deletedSince: 0,
      cancelledBeforeTheWrite: true,
    })
    expect(cancelled.localStateChangedOnACancel).toBe(false)
    expect(RESTORE_REPORT_DAYS).toBe(30)
    expect(cancelled.reportKeptInDiagnosticsDays).toBe(30)
  })
})

describe('restoreOlderEpoch', () => {
  it('keeps the backup epoch and fetches the old key when it still exists', () => {
    const older = restoreOlderEpoch({ backupEpoch: 2, currentEpoch: 4, oldEpochKeyExists: true })
    expect(older.keepsTheBackupEpoch).toBe(true)
    expect(older.fetchesTheOldKey).toBe(true)
    expect(older.refused).toBe(false)
    expect(older.rewritesIntoTheCurrentEpochSilently).toBe(false)
  })

  it('refuses when the old epoch key is gone and names the epoch count', () => {
    const missing = restoreOlderEpoch({ backupEpoch: 2, currentEpoch: 4, oldEpochKeyExists: false })
    expect(missing.refused).toBe(true)
    expect(missing.refusalNamesTheEpochCount).toBe(true)
    expect(missing.reportSeparatesItemsByEpoch).toBe(true)
  })

  it('needs no old key when the backup is already at the current epoch', () => {
    const same = restoreOlderEpoch({ backupEpoch: 4, currentEpoch: 4, oldEpochKeyExists: false })
    expect(same.refused).toBe(false)
    expect(same.fetchesTheOldKey).toBe(false)
  })
})

describe('restoreVersusPendingWrite', () => {
  it('keeps a newer pending write and stores the backup as a conflict copy', () => {
    const pending = restoreVersusPendingWrite({ pendingVersion: 6, backupVersion: 4 })
    expect(pending.pendingWriteWins).toBe(true)
    expect(pending.backupBecomesAConflictCopy).toBe(true)
    expect(pending.mergesTheTwo).toBe(false)
    expect(pending.conflictCopyCountInTheReport).toBe(1)
  })

  it('creates no conflict copy when the backup is at least as new', () => {
    const backup = restoreVersusPendingWrite({ pendingVersion: 3, backupVersion: 4 })
    expect(backup.pendingWriteWins).toBe(false)
    expect(backup.backupBecomesAConflictCopy).toBe(false)
    expect(backup.conflictCopyCountInTheReport).toBe(0)
    expect(backup.conflictCopyKeepsTheBackupEpoch).toBe(true)
  })
})

describe('restoreWithoutEnrolment', () => {
  it('refuses without an enrolled device and offers the ceremony', () => {
    const refused = restoreWithoutEnrolment({ deviceEnrolled: false, recoveryRouteExists: true })
    expect(refused.refused).toBe(true)
    expect(refused.refusalOffersTheCeremony).toBe(true)
    expect(refused.keepsTheBackupUntouched).toBe(true)
    expect(refused.usesTheBackupsWrappedKey).toBe(false)
  })

  it('refuses without a recovery route and never writes a device record', () => {
    const noRoute = restoreWithoutEnrolment({ deviceEnrolled: true, recoveryRouteExists: false })
    expect(noRoute.refused).toBe(true)
    expect(noRoute.refusalOffersTheCeremony).toBe(false)
    expect(noRoute.writesADeviceRecordFromTheBackup).toBe(false)
    expect(
      restoreWithoutEnrolment({ deviceEnrolled: true, recoveryRouteExists: true }).refused,
    ).toBe(false)
  })
})

describe('restoreRefusals', () => {
  const base = {
    newerItemsShare: 0,
    backupPredatesAnIrreversibleRotation: false,
    legalHoldActive: false,
    overrideTyped: false,
    requesterIsTheOwner: true,
  }

  it('refuses a legal hold and an irreversible rotation with no override', () => {
    const hold = restoreRefusals({ ...base, legalHoldActive: true })
    expect(hold.reason).toBe('legalHold')
    expect(hold.overridable).toBe(false)
    const rotation = restoreRefusals({ ...base, backupPredatesAnIrreversibleRotation: true })
    expect(rotation.reason).toBe('irreversibleRotation')
    expect(rotation.refused).toBe(true)
  })

  it('lets the owner override a mostly newer backup with a typed confirmation', () => {
    const refused = restoreRefusals({ ...base, newerItemsShare: 0.8 })
    expect(refused.reason).toBe('mostlyNewer')
    expect(refused.overridable).toBe(true)
    expect(refused.refused).toBe(true)
    const overridden = restoreRefusals({ ...base, newerItemsShare: 0.8, overrideTyped: true })
    expect(overridden.overrideAccepted).toBe(true)
    expect(overridden.overrideRecorded).toBe(true)
    expect(overridden.refused).toBe(false)
  })

  it('refuses the override to a delegate', () => {
    const delegate = restoreRefusals({
      ...base,
      newerItemsShare: 0.8,
      overrideTyped: true,
      requesterIsTheOwner: false,
    })
    expect(delegate.overrideAccepted).toBe(false)
    expect(delegate.refused).toBe(true)
    expect(delegate.offersAnAlternative).toBe(true)
  })
})

describe('restoreJob', () => {
  it('runs in batches of fifty and resumes from the checkpoint', () => {
    const job = restoreJob({ items: 220, restartedAtBatch: 2 })
    expect(RESTORE_BATCH_SIZE).toBe(50)
    expect(job.batchSize).toBe(50)
    expect(job.itemsDone).toBe(100)
    expect(job.comparisonRerunsOnRestart).toBe(false)
    expect(job.totalFixedAtTheStartOfTheWritePhase).toBe(220)
  })

  it('stops after the current batch on cancel and yields to normal sync', () => {
    const job = restoreJob({ items: 10, restartedAtBatch: 0 })
    expect(job.cancelStopsAfterTheCurrentBatch).toBe(true)
    expect(job.yieldsToNormalSync).toBe(true)
    expect(job.auditRowPerBatch).toBe(true)
  })
})

describe('crossAccountRestore', () => {
  it('refuses a backup from another account before any write', () => {
    const refused = crossAccountRestore({ backupAccountId: 'acct-a', currentAccountId: 'acct-b' })
    expect(refused.refused).toBe(true)
    expect(refused.namesTheAccountMismatch).toBe(true)
    expect(refused.linksTheTransferFlow).toBe(true)
    expect(refused.writesAnything).toBe(false)
  })

  it('records both ids and no content, and allows the same account', () => {
    const refused = crossAccountRestore({ backupAccountId: 'acct-a', currentAccountId: 'acct-b' })
    expect(refused.recordsBothAccountIds).toBe(true)
    expect(refused.recordsContent).toBe(false)
    expect(
      crossAccountRestore({ backupAccountId: 'acct-a', currentAccountId: 'acct-a' }).refused,
    ).toBe(false)
  })
})

describe('restoreSummary', () => {
  it('shows four lines with zeros included and no titles', () => {
    const summary = restoreSummary({
      restored: 0,
      skipped: 0,
      deletedSince: 0,
      conflictCopies: 0,
      refused: false,
    })
    expect(summary.lines.length).toBe(4)
    expect(summary.showsZeroCounts).toBe(true)
    expect(summary.namesItemTitles).toBe(false)
    expect(summary.offersTheItemListAndAnExport).toBe(true)
  })

  it('shows the refusal instead of the summary', () => {
    const refused = restoreSummary({
      restored: 1,
      skipped: 0,
      deletedSince: 0,
      conflictCopies: 0,
      refused: true,
    })
    expect(refused.showsTheRefusalInstead).toBe(true)
    expect(refused.lines).toEqual([])
    expect(refused.shownOnce).toBe(true)
  })
})

describe('restoreMark', () => {
  it('marks a restored item without touching its title', () => {
    const mark = restoreMark({ alreadyMarked: false, editedSince: false })
    expect(mark.markedWithTheRestoreId).toBe(true)
    expect(mark.visibleInTheItemDetail).toBe(true)
    expect(mark.visibleInTheTitle).toBe(false)
    expect(mark.treatedDifferentlyForAccessOrSync).toBe(false)
  })

  it('does not re-mark on a later restore and clears the mark on edit', () => {
    expect(restoreMark({ alreadyMarked: true, editedSince: false }).markedWithTheRestoreId).toBe(
      false,
    )
    expect(
      restoreMark({ alreadyMarked: true, editedSince: false }).markedAgainOnALaterRestore,
    ).toBe(true)
    expect(restoreMark({ alreadyMarked: true, editedSince: true }).removedOnEdit).toBe(true)
    expect(
      restoreMark({ alreadyMarked: false, editedSince: false })
        .writtenInTheSameTransactionAsTheItem,
    ).toBe(true)
  })
})
