/**
 * Restoring an old backup over a newer vault (spec 27.60, ENC-590..599).
 *
 * A restore compares before it writes, keeps the epoch each item came from,
 * never overwrites a newer local write, and cannot enrol a device or move
 * content between accounts. These functions take the comparison counts, epochs
 * and refusals as input and state what the person sees and what is written.
 */

export const RESTORE_LIMITS = [
  'cannotBringBackContentDeletedBeforeTheBackupWasTaken',
  'cannotRestoreContentWhoseEpochKeyNoLongerExists',
  'cannotEnrolADeviceOrReplaceALostRecoveryRoute',
  'cannotOverwriteNewerContent',
  'cannotMoveContentBetweenAccounts',
  'cannotRestoreABackupThatWasNeverCompleted',
] as const

export const RESTORE_BATCH_SIZE = 50
export const RESTORE_REPORT_DAYS = 30

export function restoreLimits(): readonly string[] {
  return RESTORE_LIMITS
}

/** ENC-590: compare first, then write. */
export function restoreComparison(input: {
  itemsNewerThanTheService: number
  itemsOlder: number
  deletedSince: number
  cancelledBeforeTheWrite: boolean
}): {
  compares: readonly string[]
  report: { restore: number; skip: number; deletedSince: number }
  writtenBeforeTheComparisonFinishes: false
  localStateChangedOnACancel: false
  reportKeptInDiagnosticsDays: number
} {
  return {
    compares: ['itemIds', 'versionNumbers', 'epochs', 'keyStoreCheckValue'],
    report: {
      restore: input.itemsNewerThanTheService,
      skip: input.itemsOlder,
      deletedSince: input.deletedSince,
    },
    writtenBeforeTheComparisonFinishes: false,
    localStateChangedOnACancel: false,
    reportKeptInDiagnosticsDays: RESTORE_REPORT_DAYS,
  }
}

/** ENC-591: a restored item keeps the epoch it came from. */
export function restoreOlderEpoch(input: {
  backupEpoch: number
  currentEpoch: number
  oldEpochKeyExists: boolean
}): {
  keepsTheBackupEpoch: true
  fetchesTheOldKey: boolean
  refused: boolean
  refusalNamesTheEpochCount: boolean
  rewritesIntoTheCurrentEpochSilently: false
  reportSeparatesItemsByEpoch: true
} {
  const older = input.backupEpoch < input.currentEpoch
  return {
    keepsTheBackupEpoch: true,
    fetchesTheOldKey: older && input.oldEpochKeyExists,
    refused: older && !input.oldEpochKeyExists,
    refusalNamesTheEpochCount: older && !input.oldEpochKeyExists,
    rewritesIntoTheCurrentEpochSilently: false,
    reportSeparatesItemsByEpoch: true,
  }
}

/** ENC-592: a pending write wins and the backup copy becomes a conflict copy. */
export function restoreVersusPendingWrite(input: {
  pendingVersion: number
  backupVersion: number
}): {
  pendingWriteWins: boolean
  backupBecomesAConflictCopy: boolean
  mergesTheTwo: false
  conflictCopyKeepsTheBackupEpoch: true
  conflictCopyCountInTheReport: number
  deletableLikeAnyItem: true
} {
  const pendingWins = input.pendingVersion >= input.backupVersion
  return {
    pendingWriteWins: pendingWins,
    backupBecomesAConflictCopy: pendingWins,
    mergesTheTwo: false,
    conflictCopyKeepsTheBackupEpoch: true,
    conflictCopyCountInTheReport: pendingWins ? 1 : 0,
    deletableLikeAnyItem: true,
  }
}

/** ENC-593: a backup restores content, never a device. */
export function restoreWithoutEnrolment(input: {
  deviceEnrolled: boolean
  recoveryRouteExists: boolean
}): {
  runsTheCeremonyFirst: true
  usesTheBackupsWrappedKey: false
  refused: boolean
  refusalOffersTheCeremony: boolean
  keepsTheBackupUntouched: boolean
  writesADeviceRecordFromTheBackup: false
} {
  const refused = !input.deviceEnrolled || !input.recoveryRouteExists
  return {
    runsTheCeremonyFirst: true,
    usesTheBackupsWrappedKey: false,
    refused,
    refusalOffersTheCeremony: refused && !input.deviceEnrolled,
    keepsTheBackupUntouched: refused,
    writesADeviceRecordFromTheBackup: false,
  }
}

/** ENC-594: the refusals, and the one a person can override. */
export function restoreRefusals(input: {
  newerItemsShare: number
  backupPredatesAnIrreversibleRotation: boolean
  legalHoldActive: boolean
  overrideTyped: boolean
  requesterIsTheOwner: boolean
}): {
  refused: boolean
  reason: 'mostlyNewer' | 'irreversibleRotation' | 'legalHold' | null
  overridable: boolean
  overrideAccepted: boolean
  overrideRecorded: boolean
  offersAnAlternative: boolean
} {
  const reason = ((): 'mostlyNewer' | 'irreversibleRotation' | 'legalHold' | null => {
    if (input.legalHoldActive) return 'legalHold'
    if (input.backupPredatesAnIrreversibleRotation) return 'irreversibleRotation'
    if (input.newerItemsShare > 0.5) return 'mostlyNewer'
    return null
  })()
  const overridable = reason === 'mostlyNewer'
  const overrideAccepted = overridable && input.overrideTyped && input.requesterIsTheOwner
  return {
    refused: reason !== null && !overrideAccepted,
    reason,
    overridable,
    overrideAccepted,
    overrideRecorded: overrideAccepted,
    offersAnAlternative: reason !== null,
  }
}

/** ENC-595: a long restore is a resumable job. */
export function restoreJob(input: { items: number; restartedAtBatch: number }): {
  batchSize: number
  checkpointsAfterEachBatch: true
  totalFixedAtTheStartOfTheWritePhase: number
  itemsDone: number
  comparisonRerunsOnRestart: false
  cancelStopsAfterTheCurrentBatch: true
  auditRowPerBatch: true
  yieldsToNormalSync: true
} {
  return {
    batchSize: RESTORE_BATCH_SIZE,
    checkpointsAfterEachBatch: true,
    totalFixedAtTheStartOfTheWritePhase: input.items,
    itemsDone: Math.max(0, input.restartedAtBatch) * RESTORE_BATCH_SIZE,
    comparisonRerunsOnRestart: false,
    cancelStopsAfterTheCurrentBatch: true,
    auditRowPerBatch: true,
    yieldsToNormalSync: true,
  }
}

/** ENC-596: a backup is not a transfer mechanism. */
export function crossAccountRestore(input: { backupAccountId: string; currentAccountId: string }): {
  refused: boolean
  namesTheAccountMismatch: boolean
  linksTheTransferFlow: boolean
  writesAnything: false
  recordsBothAccountIds: boolean
  recordsContent: false
} {
  const mismatch = input.backupAccountId !== input.currentAccountId
  return {
    refused: mismatch,
    namesTheAccountMismatch: mismatch,
    linksTheTransferFlow: mismatch,
    writesAnything: false,
    recordsBothAccountIds: mismatch,
    recordsContent: false,
  }
}

/** ENC-597: four lines, zeros included. */
export function restoreSummary(input: {
  restored: number
  skipped: number
  deletedSince: number
  conflictCopies: number
  refused: boolean
}): {
  lines: readonly string[]
  showsZeroCounts: true
  namesItemTitles: false
  offersTheItemListAndAnExport: true
  shownOnce: true
  showsTheRefusalInstead: boolean
} {
  const lines = [
    `restored ${input.restored}`,
    `skipped ${input.skipped}`,
    `deleted since ${input.deletedSince}`,
    `conflict copies ${input.conflictCopies}`,
  ]
  return {
    lines: input.refused ? [] : lines,
    showsZeroCounts: true,
    namesItemTitles: false,
    offersTheItemListAndAnExport: true,
    shownOnce: true,
    showsTheRefusalInstead: input.refused,
  }
}

/** ENC-598: a half finished restore is a valid state, and the mark says so. */
export function restoreMark(input: { alreadyMarked: boolean; editedSince: boolean }): {
  markedWithTheRestoreId: boolean
  visibleInTheItemDetail: true
  visibleInTheTitle: false
  markedAgainOnALaterRestore: boolean
  treatedDifferentlyForAccessOrSync: false
  removedOnEdit: boolean
  writtenInTheSameTransactionAsTheItem: true
} {
  return {
    markedWithTheRestoreId: !input.alreadyMarked && !input.editedSince,
    visibleInTheItemDetail: true,
    visibleInTheTitle: false,
    markedAgainOnALaterRestore: input.alreadyMarked,
    treatedDifferentlyForAccessOrSync: false,
    removedOnEdit: input.editedSince,
    writtenInTheSameTransactionAsTheItem: true,
  }
}
