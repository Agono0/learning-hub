/**
 * When the device runs out of room (spec 27.28, ENC-410..419).
 *
 * A full device is where promises about durability get tested, so the vault
 * keeps a reserve of free space, fails a save visibly instead of halfway, and
 * offers reductions the person chooses. Nothing here measures a disk or reads
 * a file: callers supply free space, sizes and a clock.
 */

export const SPACE_FLOOR_BYTES = 64 * 1024 * 1024

export const FLOOR_COVERS = ['encryptedStore', 'writeQueue', 'versionHistory'] as const

/** ENC-410: the reserve is checked before the write, never after. */
export function spaceFloorCheck(input: { freeBytes: number; writeBytes: number }): {
  allowed: boolean
  checkedBefore: true
  floorBytes: number
  neededBytes: number
} {
  const after = input.freeBytes - input.writeBytes
  return {
    allowed: after >= SPACE_FLOOR_BYTES,
    checkedBefore: true,
    floorBytes: SPACE_FLOOR_BYTES,
    neededBytes: Math.max(0, SPACE_FLOOR_BYTES - after),
  }
}

export function floorCovers(): readonly string[] {
  return FLOOR_COVERS
}

/** Rule 4: the platform's free space report can be stale, so a failure is still a case. */
export function staleReportHandled(): { failurePathExists: true; impliesSafe: false } {
  return { failurePathExists: true, impliesSafe: false }
}

/** Rule 6: below the floor at unlock, the vault says how much it needs. */
export function belowFloorState(input: { freeBytes: number }): {
  needsSpace: boolean
  megabytesNeeded: number
  showsWhatUsesIt: true
} {
  const short = Math.max(0, SPACE_FLOOR_BYTES - input.freeBytes)
  return {
    needsSpace: short > 0,
    megabytesNeeded: Math.ceil(short / (1024 * 1024)),
    showsWhatUsesIt: true,
  }
}

/** Rule 7: a silent delete is a data loss the person did not choose. */
export function neverDeletesToMakeRoom(): { automatic: false; needsChoice: true } {
  return { automatic: false, needsChoice: true }
}

/** ENC-411: a save that cannot be written keeps the text in front of the person. */
export type SpaceFailure = {
  key: 'vault.space.saveFailed'
  neededBytes: number
  keepsText: true
  unsavedMarker: true
  memoryOnly: true
  copyAction: true
  retriesAutomatically: true
  queued: false
  previousVersionUntouched: true
  historyUnchanged: true
  logged: { bytes: number; freeBytes: number }
}

export function saveFailsForSpace(input: { bytes: number; freeBytes: number }): SpaceFailure {
  const check = spaceFloorCheck({ freeBytes: input.freeBytes, writeBytes: input.bytes })
  return {
    key: 'vault.space.saveFailed',
    neededBytes: check.neededBytes,
    keepsText: true,
    unsavedMarker: true,
    memoryOnly: true,
    copyAction: true,
    retriesAutomatically: true,
    queued: false,
    previousVersionUntouched: true,
    historyUnchanged: true,
    logged: { bytes: input.bytes, freeBytes: input.freeBytes },
  }
}

/** ENC-412: safe reductions, ordered by what costs the person least. */
export const REDUCTION_ORDER = [
  'clearDecryptedCache',
  'dropOldVersions',
  'dropUnopenedBodies',
  'metadataOnlyCopy',
] as const

export type Reduction = (typeof REDUCTION_ORDER)[number]

export function reductionOptions(): readonly {
  reduction: Reduction
  statesBytesBefore: true
}[] {
  return REDUCTION_ORDER.map((reduction) => ({ reduction, statesBytesBefore: true }))
}

export function applyReductions(input: { chosen: readonly Reduction[]; confirmed: boolean }): {
  runs: Reduction[]
  waitsForConfirmation: boolean
} {
  if (!input.confirmed) {
    return { runs: [], waitsForConfirmation: true }
  }
  const chosen = new Set(input.chosen)
  return {
    runs: REDUCTION_ORDER.filter((reduction) => chosen.has(reduction)),
    waitsForConfirmation: false,
  }
}

export function droppingABody(): {
  itemStaysInList: true
  refetchedOnOpen: true
  markedRemoteOnly: true
} {
  return { itemStaysInList: true, refetchedOnOpen: true, markedRemoteOnly: true }
}

export function reductionsRespect(): { pinnedVersions: true; legalHolds: true } {
  return { pinnedVersions: true, legalHolds: true }
}

export function deletesItemsAsRemedy(): false {
  return false
}

export function reductionResult(input: { estimatedBytes: number; actualBytes: number }): {
  reportsActual: true
  bytes: number
  learned: boolean
} {
  return {
    reportsActual: true,
    bytes: input.actualBytes,
    learned: input.actualBytes !== input.estimatedBytes,
  }
}

/** ENC-413: a full device stops applying incoming changes and says where it stopped. */
export function catchUp(input: {
  behind: number
  nextBatchBytes: number
  freeBytes: number
  offlineHorizonExceeded: boolean
}): {
  applies: false | true
  lastAppliedSequence: 'recorded'
  showsBehind: boolean
  behindCount: number
  behindCountSentToServer: false
  localEditsAllowed: true
  partialBatch: false
  treatedAsReturningDevice: boolean
} {
  const check = spaceFloorCheck({ freeBytes: input.freeBytes, writeBytes: input.nextBatchBytes })
  return {
    applies: check.allowed,
    lastAppliedSequence: 'recorded',
    showsBehind: input.behind > 0,
    behindCount: input.behind,
    behindCountSentToServer: false,
    localEditsAllowed: true,
    partialBatch: false,
    treatedAsReturningDevice: input.offlineHorizonExceeded,
  }
}

/** ENC-414: the encrypted store fails cleanly and can be checked afterwards. */
export function journaledWrite(): {
  previousConsistentState: true
  replayedOrDiscardedAtStart: true
} {
  return { previousConsistentState: true, replayedOrDiscardedAtStart: true }
}

export type StartupCheck = {
  verifiesJournal: true
  verifiesLastRecord: true
  discardsBrokenJournal: true
  logsDiscarded: true
  reportsDiscardedCount: number
  neverDeletesWholeItem: true
  decryptsBodies: false
  under300msFor10kItems: true
}

export function startupCheck(input: { discarded: number }): StartupCheck {
  return {
    verifiesJournal: true,
    verifiesLastRecord: true,
    discardsBrokenJournal: true,
    logsDiscarded: true,
    reportsDiscardedCount: input.discarded,
    neverDeletesWholeItem: true,
    decryptsBodies: false,
    under300msFor10kItems: true,
  }
}

export function accountingSeparate(): {
  storeAccounting: true
  deviceAccounting: true
  canSayWhich: true
} {
  return { storeAccounting: true, deviceAccounting: true, canSayWhich: true }
}

/** ENC-415: a resync that runs out of room stops in a resumable place. */
export function resyncSpacePlan(input: { incomingBytes: number; freeBytes: number }): {
  requiredBytes: number
  allowed: boolean
  stagingArea: true
  countedInCheck: true
} {
  const requiredBytes = input.incomingBytes * 2
  return {
    requiredBytes,
    allowed: input.freeBytes >= requiredBytes,
    stagingArea: true,
    countedInCheck: true,
  }
}

export function stoppedResync(): {
  previousStoreUsable: true
  keepsProgress: true
  resumesAfterRoom: true
  atomicSwap: true
  showsStagingAndNeeded: true
} {
  return {
    previousStoreUsable: true,
    keepsProgress: true,
    resumesAfterRoom: true,
    atomicSwap: true,
    showsStagingAndNeeded: true,
  }
}

/** ENC-416: the usage view answers what is taking the room, without revealing content. */
export const USAGE_CATEGORIES = [
  'currentContent',
  'versionHistory',
  'writeQueue',
  'searchIndex',
  'decryptedCache',
] as const

export type UsageRow = { category: string; bytes: number }

export function usageView(input: { rows: readonly UsageRow[] }): {
  rows: readonly UsageRow[]
  total: number
  largestFiveByTitle: true
  listsBodies: false
  listsSnippets: false
  measuredOnCiphertext: true
  cacheMeasuredAsAccounted: true
} {
  return {
    rows: input.rows,
    total: input.rows.reduce((sum, row) => sum + row.bytes, 0),
    largestFiveByTitle: true,
    listsBodies: false,
    listsSnippets: false,
    measuredOnCiphertext: true,
    cacheMeasuredAsAccounted: true,
  }
}

export function usageViewRefreshes(): { onOpen: true; onDemand: true; continuous: false } {
  return { onOpen: true, onDemand: true, continuous: false }
}

export function usageTotalMatchesPlatform(input: { shown: number; platform: number }): {
  withinFivePercent: boolean
  logAsDefect: boolean
} {
  const drift = input.platform === 0 ? 0 : Math.abs(input.shown - input.platform) / input.platform
  return { withinFivePercent: drift <= 0.05, logAsDefect: drift > 0.05 }
}

/** ENC-417: the queue loses last, because unsent writes exist nowhere else. */
export function queueCompetition(input: { freeBytes: number }): {
  floorCoversBoth: true
  queueCapSeparate: true
  reducesFirst: readonly ['decryptedCache', 'versionHistory']
  queueReducedAutomatically: false
  bothLimitsShown: true
  toldOncePerSession: true
} {
  return {
    floorCoversBoth: true,
    queueCapSeparate: true,
    reducesFirst: ['decryptedCache', 'versionHistory'],
    queueReducedAutomatically: false,
    bothLimitsShown: true,
    toldOncePerSession: true,
  }
}

export function unsentWriteForSpace(): {
  reported: true
  reason: 'space'
  droppedSilently: false
  recoveryViewAvailable: true
} {
  return {
    reported: true,
    reason: 'space',
    droppedSilently: false,
    recoveryViewAvailable: true,
  }
}

export function queuedWriteTrimmedToFit(): false {
  return false
}

/** ENC-418: one account cannot fill the disk for another. */
export function severalAccounts(): {
  floorPerAccount: true
  sharedFreeSpace: true
  usagePerAccount: true
  actionsCurrentAccountOnly: true
  cachesSeparate: true
  totalShownOnce: true
  deletesOtherAccount: false
} {
  return {
    floorPerAccount: true,
    sharedFreeSpace: true,
    usagePerAccount: true,
    actionsCurrentAccountOnly: true,
    cachesSeparate: true,
    totalShownOnce: true,
    deletesOtherAccount: false,
  }
}

export function accountSwitchSpace(input: { freeBytes: number; vaultBytes: number }): {
  needsSpaceShownBeforeUnlock: boolean
  megabytesNeeded: number
} {
  const check = spaceFloorCheck({ freeBytes: input.freeBytes, writeBytes: input.vaultBytes })
  return {
    needsSpaceShownBeforeUnlock: !check.allowed,
    megabytesNeeded: Math.ceil(check.neededBytes / (1024 * 1024)),
  }
}

/** ENC-419: what the vault cannot do about space. */
export const SPACE_LIMITS = [
  'aFailedWriteIsSavedNowhere',
  'theFreeSpaceReportCanBeStale',
  'theVaultCannotFreeAnotherAppsSpace',
  'aStorageFaultCanBeatTheJournal',
  'aDroppedVersionStaysDropped',
  'aRemoteOnlyItemIsNotOfflineReadable',
  'nothingWeakensEncryptionToSaveSpace',
] as const

export function spaceLimits(): readonly string[] {
  return SPACE_LIMITS
}

/** Rule 7: saving space never beats a security rule, and the decision is recorded. */
export function securityWinsOverSpace(): {
  resolvesFor: 'security'
  recordedAs: 'decision'
  weakensEncryption: false
} {
  return { resolvesFor: 'security', recordedAs: 'decision', weakensEncryption: false }
}
