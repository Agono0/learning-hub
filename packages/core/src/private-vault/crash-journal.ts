/**
 * When the power goes out mid write (spec 27.57, ENC-560..569).
 *
 * Every local write is journalled before it is applied, a torn write leaves
 * either the old version or the new one and never a mixture, and a start up
 * sweep repairs what a crash left behind without a key. These functions take
 * the journal state, blob hashes and counts as input and state the outcome; no
 * plaintext and no key material passes through them.
 */

export const CRASH_SAFETY_LIMITS = [
  'cannotRecoverContentThePersonNeverTyped',
  'cannotGuaranteeDurabilityOnStorageThatLiesAboutItsFlush',
  'cannotRecoverAWriteDiscardedByTheVersionRule',
  'cannotProtectAPhysicallyDamagedStore',
  'cannotMakeTheSweepInstantOnALargeStore',
  'cannotUndoARepair',
] as const

export const SWEEP_BUDGET_MS = 2000
export const ORPHAN_MIN_AGE_MINUTES = 60
export const UPLOAD_IDEMPOTENCY_EXPIRY_HOURS = 24

export function crashSafetyLimits(): readonly string[] {
  return CRASH_SAFETY_LIMITS
}

/** ENC-560: journal, flush, apply, mark done. */
export function journalWrite(input: { flushedBeforeTheRowUpdate: boolean }): {
  recordFields: readonly string[]
  flushAwaited: boolean
  markedDoneInASecondFlush: true
  trimmedOnTheNextStart: true
  journalCheckBeforeAnyItemIsServed: true
  perStoreNotPerItem: true
  containsPlaintext: false
  containsKeyMaterial: false
} {
  return {
    recordFields: ['itemId', 'newCiphertextHash', 'newVersion', 'previousVersion'],
    flushAwaited: input.flushedBeforeTheRowUpdate,
    markedDoneInASecondFlush: true,
    trimmedOnTheNextStart: true,
    journalCheckBeforeAnyItemIsServed: true,
    perStoreNotPerItem: true,
    containsPlaintext: false,
    containsKeyMaterial: false,
  }
}

/** ENC-561: apply when the blob exists and its hash matches, discard otherwise. */
export function tornWrite(input: {
  stoppedAfter: 'journal' | 'tempBlob' | 'rename' | 'rowUpdate'
  referencedBlobExists: boolean
  hashMatches: boolean
}): {
  outcome: 'oldVersion' | 'newVersion' | 'orphanBlob' | 'applied' | 'corruption'
  partiallyApplied: false
  decryptsToOneCompleteVersion: boolean
  repairSweepDeletesTheOrphan: boolean
} {
  const outcome = ((): 'oldVersion' | 'newVersion' | 'orphanBlob' | 'applied' | 'corruption' => {
    if (input.stoppedAfter === 'rowUpdate') {
      if (!input.referencedBlobExists) return 'corruption'
      return input.hashMatches ? 'applied' : 'corruption'
    }
    if (input.stoppedAfter === 'rename') return 'orphanBlob'
    if (input.stoppedAfter === 'tempBlob') return 'oldVersion'
    return 'oldVersion'
  })()
  return {
    outcome,
    partiallyApplied: false,
    decryptsToOneCompleteVersion: outcome !== 'corruption',
    repairSweepDeletesTheOrphan: outcome === 'orphanBlob',
  }
}

/** ENC-562: an interrupted write never beats a newer one. */
export function interruptedThenSuperseded(input: { localVersion: number; remoteVersion: number }): {
  applyLocallyFirst: true
  newerRemoteWins: boolean
  keptAsAConflictCopy: boolean
  treatedAsASuccessfulSync: false
  stillPendingUpload: true
  retriedAfterTheConflictResolves: false
  versionMismatchMeansDiscard: true
} {
  const superseded = input.remoteVersion > input.localVersion
  return {
    applyLocallyFirst: true,
    newerRemoteWins: superseded,
    keptAsAConflictCopy: superseded,
    treatedAsASuccessfulSync: false,
    stillPendingUpload: true,
    retriedAfterTheConflictResolves: false,
    versionMismatchMeansDiscard: true,
  }
}

/** ENC-563: a crash mid ceremony leaves no key or a whole one. */
export function crashDuringCeremony(input: {
  crashedAfter: 'none' | 'localTransaction' | 'announcement'
}): {
  wrappedKeyAndDeviceRecordInOneTransaction: true
  keyWithoutARecord: false
  deviceAnnouncedOnlyAfterCommit: true
  unannouncedDeviceDiscardedOnNextStart: boolean
  invisibleInTheDeviceList: boolean
  repairedByFetching: boolean
  ceremonyRepeatedWithOneMessage: boolean
} {
  return {
    wrappedKeyAndDeviceRecordInOneTransaction: true,
    keyWithoutARecord: false,
    deviceAnnouncedOnlyAfterCommit: true,
    unannouncedDeviceDiscardedOnNextStart: input.crashedAfter === 'localTransaction',
    invisibleInTheDeviceList: input.crashedAfter === 'localTransaction',
    repairedByFetching: input.crashedAfter === 'announcement',
    ceremonyRepeatedWithOneMessage: input.crashedAfter !== 'none',
  }
}

/** ENC-564: the sweep, with a budget and a count rather than a log. */
export function repairSweep(input: {
  records: number
  applied: number
  discarded: number
  orphans: number
}): {
  runsBeforeTheStoreIsServed: true
  budgetMs: number
  deletesOrphansOlderThanMinutes: number
  summary: { applied: number; discarded: number; deleted: number }
  deletesAReferencedBlob: false
  idempotent: true
  stopsAtARecordBoundary: true
  changesOnASecondRun: number
} {
  return {
    runsBeforeTheStoreIsServed: true,
    budgetMs: SWEEP_BUDGET_MS,
    deletesOrphansOlderThanMinutes: ORPHAN_MIN_AGE_MINUTES,
    summary: { applied: input.applied, discarded: input.discarded, deleted: input.orphans },
    deletesAReferencedBlob: false,
    idempotent: true,
    stopsAtARecordBoundary: true,
    changesOnASecondRun: 0,
  }
}

/** ENC-565: an interrupted upload is retried or expires, never partially lands. */
export function interruptedUpload(input: { sameKeyDifferentBytes: boolean }): {
  idempotencyKeyIsAHash: true
  partialUploadVisibleToAnotherDevice: false
  retryWithTheSameKeyCompletesIt: true
  refusedWithDifferentBytes: boolean
  expiresAfterHours: number
  itemStaysPendingLocally: true
  keyKeptWithThePendingWrite: true
} {
  return {
    idempotencyKeyIsAHash: true,
    partialUploadVisibleToAnotherDevice: false,
    retryWithTheSameKeyCompletesIt: true,
    refusedWithDifferentBytes: input.sameKeyDifferentBytes,
    expiresAfterHours: UPLOAD_IDEMPOTENCY_EXPIRY_HOURS,
    itemStaysPendingLocally: true,
    keyKeptWithThePendingWrite: true,
  }
}

/** ENC-566: one message, counts, no stack trace. */
export function crashMessage(input: {
  crashMarkerPresent: boolean
  completed: number
  notCompleted: number
  draftsRecoverable: boolean
}): {
  shown: boolean
  saysTheAppClosedUnexpectedlyInOneSentence: boolean
  namesCompletedAndNotCompletedCounts: boolean
  offersDraftRecovery: boolean
  showsAPathOrStackTrace: false
  oncePerCrash: true
  dismissible: true
} {
  return {
    shown: input.crashMarkerPresent,
    saysTheAppClosedUnexpectedlyInOneSentence: input.crashMarkerPresent,
    namesCompletedAndNotCompletedCounts: input.crashMarkerPresent,
    offersDraftRecovery: input.draftsRecoverable && input.notCompleted > 0,
    showsAPathOrStackTrace: false,
    oncePerCrash: true,
    dismissible: true,
  }
}

/** ENC-567: a crash while locked repairs nothing that needs a key. */
export function crashWhileLocked(input: { vaultLocked: boolean }): {
  sweepRunsWithoutAKey: true
  needsToDecryptAnything: false
  refusesASweepThatWouldNeedAKey: true
  storeOpensLocked: boolean
  messageShownWhileLocked: false
  crashMarkerWrittenBeforeContentIsServed: true
} {
  return {
    sweepRunsWithoutAKey: true,
    needsToDecryptAnything: false,
    refusesASweepThatWouldNeedAKey: true,
    storeOpensLocked: input.vaultLocked,
    messageShownWhileLocked: false,
    crashMarkerWrittenBeforeContentIsServed: true,
  }
}

/** ENC-568: the same rules everywhere, with a stated gap where a platform differs. */
export function platformParity(input: { platformHasAtomicRename: boolean }): {
  sameJournalFormat: true
  sameSweepBudgetMs: number
  sequence: readonly string[]
  gapStatedInTheNotes: boolean
  listedInTheParityTable: boolean
  checkedOnEveryRelease: true
} {
  return {
    sameJournalFormat: true,
    sameSweepBudgetMs: SWEEP_BUDGET_MS,
    sequence: input.platformHasAtomicRename
      ? ['writeTemp', 'rename']
      : ['write', 'verify', 'delete'],
    gapStatedInTheNotes: !input.platformHasAtomicRename,
    listedInTheParityTable: !input.platformHasAtomicRename,
    checkedOnEveryRelease: true,
  }
}
