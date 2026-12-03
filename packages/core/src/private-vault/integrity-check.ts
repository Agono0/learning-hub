/**
 * Checking that stored ciphertext is intact (spec 27.48, ENC-470..479).
 *
 * A periodic check verifies the tag of every stored record against its header
 * and its position in the index, without decrypting a body. A record that fails
 * is quarantined and reported, never silently deleted, and a repair comes from
 * a kept version or from the service. Nothing here computes a tag, reads a
 * store or deletes a byte: callers supply the counts and what the check found.
 */

export const INTEGRITY_INTERVAL_DAYS = 7
export const INTEGRITY_BATCH_RECORDS = 500
export const QUARANTINE_DAYS = 30
export const BUDGET_MS_PER_500 = 1000
export const SLOW_PASS_FACTOR = 3
export const RETURN_CHECK_AFTER_DAYS = 7

export const INTEGRITY_LIMITS = [
  'itCannotDetectDamageThatHappenedBeforeTheRecordWasStored',
  'itCannotDetectARecordRewrittenBySomeoneWhoHoldsTheItemKey',
  'itCannotRecoverARecordWithNoIntactCopyAnywhere',
  'itCannotProtectAgainstStorageThatLiesAboutWhatItWrote',
  'itCannotRunWhileTheVaultIsLocked',
  'itCannotProveThatNothingWasDeletedBeforeTheFirstCheck',
] as const

export function integrityLimits(): readonly string[] {
  return INTEGRITY_LIMITS
}

/** ENC-470: what the check covers, and what it deliberately does not. */
export function checkCoverage(): {
  verifiesTheTag: true
  verifiesPositionInTheIndex: true
  verifiesTheVersionChain: true
  decryptsBodies: false
  coversKeptVersions: true
  coversTheWriteQueue: false
  quarantinesInPlace: true
  silentlyDeletes: false
} {
  return {
    verifiesTheTag: true,
    verifiesPositionInTheIndex: true,
    verifiesTheVersionChain: true,
    decryptsBodies: false,
    coversKeptVersions: true,
    coversTheWriteQueue: false,
    quarantinesInPlace: true,
    silentlyDeletes: false,
  }
}

/** ENC-471: weekly, in batches, never mid write, and resumable. */
export function checkSchedule(input: { saveInFlight: boolean; backgrounded: boolean }): {
  intervalDays: number
  batchRecords: number
  runs: boolean
  alsoRunsAfterCrashResyncOrStorageError: true
  runsWhileASaveIsInFlight: false
  yieldsBetweenBatches: true
  resumesFromItsLastRecord: true
  recordsItsDuration: true
  perDevice: true
} {
  return {
    intervalDays: INTEGRITY_INTERVAL_DAYS,
    batchRecords: INTEGRITY_BATCH_RECORDS,
    runs: !input.saveInFlight && !input.backgrounded,
    alsoRunsAfterCrashResyncOrStorageError: true,
    runsWhileASaveIsInFlight: false,
    yieldsBetweenBatches: true,
    resumesFromItsLastRecord: true,
    recordsItsDuration: true,
    perDevice: true,
  }
}

/** ENC-472: a repair comes from a kept version or the service, and the bad bytes are kept. */
export function repair(input: {
  keptVersionAuthenticates: boolean
  serviceCopyAuthenticates: boolean
  underLegalHold: boolean
}): {
  source: 'keptVersion' | 'service' | null
  offersDeleteOnly: boolean
  deletesWithoutAChoice: false
  quarantineDays: number
  mergesTwoVersions: false
  writesALocalHistoryLine: true
  allowedUnderLegalHold: boolean
} {
  const source = input.keptVersionAuthenticates
    ? 'keptVersion'
    : input.serviceCopyAuthenticates
      ? 'service'
      : null
  return {
    source,
    offersDeleteOnly: source === null,
    deletesWithoutAChoice: false,
    quarantineDays: QUARANTINE_DAYS,
    mergesTwoVersions: false,
    writesALocalHistoryLine: true,
    allowedUnderLegalHold: input.underLegalHold,
  }
}

/** ENC-473: damage is reported per item, in plain words, and silence means clean. */
export function damageReport(input: { damaged: number }): {
  showsTheStateInTheList: boolean
  oneSummaryPerCheck: boolean
  noticeWhenNothingFound: false
  saysCorruptOrFatal: false
  blamesTheWholeVault: false
  offersItemIdsForSupport: boolean
  clearsWhenRepaired: true
} {
  return {
    showsTheStateInTheList: input.damaged > 0,
    oneSummaryPerCheck: input.damaged > 0,
    noticeWhenNothingFound: false,
    saysCorruptOrFatal: false,
    blamesTheWholeVault: false,
    offersItemIdsForSupport: input.damaged > 0,
    clearsWhenRepaired: true,
  }
}

/** ENC-474: in a shared vault the service copy is the reference. */
export function sharedDamage(input: { serviceCopyAuthenticates: boolean }): {
  repairsFromTheService: true
  needsAnotherPersonsApproval: false
  marksDamagedForEveryone: boolean
  historyNamesWhoRepaired: true
  editableWhileDamaged: false
  changesLabelOrAccess: false
} {
  return {
    repairsFromTheService: true,
    needsAnotherPersonsApproval: false,
    marksDamagedForEveryone: !input.serviceCopyAuthenticates,
    historyNamesWhoRepaired: true,
    editableWhileDamaged: false,
    changesLabelOrAccess: false,
  }
}

/** ENC-475: a missing version is damage, a dropped version is not. */
export function chainGap(input: { inChainButMissing: boolean; droppedByPolicy: boolean }): {
  reportedAsMissing: boolean
  reportedAsDropped: boolean
  numbersAfterABreak: 'unverifiable'
  recordsARestoredNumber: true
  permanentGapStopsReReporting: true
  blocksReadingTheCurrentVersion: false
} {
  return {
    reportedAsMissing: input.inChainButMissing && !input.droppedByPolicy,
    reportedAsDropped: input.droppedByPolicy,
    numbersAfterABreak: 'unverifiable',
    recordsARestoredNumber: true,
    permanentGapStopsReReporting: true,
    blocksReadingTheCurrentVersion: false,
  }
}

/** ENC-476: the stated cost, and when the check stands down. */
export function checkCost(input: {
  records: number
  measuredMs: number
  lowPower: boolean
  throttling: boolean
}): {
  budgetMsPer500: number
  estimatedMs: number
  runsOnABackgroundThread: true
  measuredCostInDebugLog: true
  deferredInLowPower: boolean
  runsWhileThrottling: false
  slowPassFactor: number
  slowPassIsADefect: boolean
} {
  const estimatedMs = Math.ceil(input.records / INTEGRITY_BATCH_RECORDS) * BUDGET_MS_PER_500
  return {
    budgetMsPer500: BUDGET_MS_PER_500,
    estimatedMs,
    runsOnABackgroundThread: true,
    measuredCostInDebugLog: true,
    deferredInLowPower: input.lowPower,
    runsWhileThrottling: false,
    slowPassFactor: SLOW_PASS_FACTOR,
    slowPassIsADefect: input.measuredMs > estimatedMs * SLOW_PASS_FACTOR,
  }
}

/** ENC-477: the person can run it now, stop it, and the schedule continues from there. */
export function runNow(input: { unlocked: boolean; stopped: boolean }): {
  available: boolean
  sameBatchingAsTheSchedule: true
  stoppable: true
  keepsTheResumePosition: boolean
  showsTheResultOnTheSameScreen: true
  statesTheExpectedDuration: true
  needsTheItemKeys: true
} {
  return {
    available: input.unlocked,
    sameBatchingAsTheSchedule: true,
    stoppable: true,
    keepsTheResumePosition: input.stopped,
    showsTheResultOnTheSameScreen: true,
    statesTheExpectedDuration: true,
    needsTheItemKeys: true,
  }
}

/** ENC-478: a device back from a long absence checks what it holds before it applies anything. */
export function checkOnReturn(input: { daysOffline: number }): {
  checksLocalRecordsFirst: boolean
  doesNotOverwriteWithAServiceCopyUntilChosen: true
  limitedToRecordsTheDeviceHolds: true
  countsTowardTheWeeklySchedule: true
  appearsInTheCatchUpSummary: true
  runsAfterMetadataWhenVeryLongAbsence: boolean
} {
  const returning = input.daysOffline >= RETURN_CHECK_AFTER_DAYS
  return {
    checksLocalRecordsFirst: returning,
    doesNotOverwriteWithAServiceCopyUntilChosen: true,
    limitedToRecordsTheDeviceHolds: true,
    countsTowardTheWeeklySchedule: true,
    appearsInTheCatchUpSummary: true,
    runsAfterMetadataWhenVeryLongAbsence: returning,
  }
}
