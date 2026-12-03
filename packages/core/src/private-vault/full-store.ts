/**
 * When the storage is full (spec 27.77, ENC-760..769).
 *
 * A write that does not fit fails whole and leaves the previous version readable.
 * The vault asks the store for its limit and its use, and it never frees room by
 * removing a version, a branch or a held item.
 */

export const FULL_STORE_LIMITS = [
  'cannotMakeRoomByItself',
  'cannotSeeRoomAnotherTenantUsesOnASharedStore',
  'cannotResumeAnUploadWhoseChunksWereCleanedUp',
  'cannotKeepAQueuedChangeIfTheDeviceLosesItsLocalVault',
  'cannotProtectTheReserveFromAnotherTenant',
  'cannotCompleteAMoveWithoutRoomForTwoCopies',
] as const

export const RESERVE_BYTES = 64 * 1024
export const LOCAL_QUEUE_CAP_BYTES = 256 * 1024 * 1024

export function fullStoreLimits(): readonly string[] {
  return FULL_STORE_LIMITS
}

/** ENC-760: a full store fails the write and keeps the old item. */
export function writeIntoAFullStore(input: { storeReportsNoRoom: boolean }): {
  refusedBeforeAnyChunk: boolean
  removesItsOwnChunksOnAPartialFailure: true
  marksTheItemBroken: false
  compressesOtherItemsToMakeRoom: false
  previousVersionStaysReadable: true
} {
  return {
    refusedBeforeAnyChunk: input.storeReportsNoRoom,
    removesItsOwnChunksOnAPartialFailure: true,
    marksTheItemBroken: false,
    compressesOtherItemsToMakeRoom: false,
    previousVersionStaysReadable: true,
  }
}

/** ENC-761: how much room a write needs. */
export function roomNeeded(input: {
  storeReportsLimit: boolean
  writeBytes: number
  usedBytes: number
}): {
  preChecked: boolean
  needs: number
  includesTheChunkOverhead: true
  checksOncePerWrite: true
  useCanBeStaleByMinutes: true
} {
  return {
    preChecked: input.storeReportsLimit,
    needs: input.writeBytes,
    includesTheChunkOverhead: true,
    checksOncePerWrite: true,
    useCanBeStaleByMinutes: true,
  }
}

/** ENC-762: a full store during a chunked upload. */
export function chunkedUploadOutOfRoom(input: { failedChunkIndex: number }): {
  stopsAtTheFailedChunk: true
  writesTheManifest: false
  namesTheChunkIndex: number
  keepsTheConfirmedIndexForARetry: true
  resumesWithinHours: number
} {
  return {
    stopsAtTheFailedChunk: true,
    writesTheManifest: false,
    namesTheChunkIndex: input.failedChunkIndex,
    keepsTheConfirmedIndexForARetry: true,
    resumesWithinHours: 24,
  }
}

/** ENC-763: a person who frees space. */
export function storageView(input: { hasItems: boolean }): {
  groups: readonly string[]
  listsItemNames: false
  offersOldVersionCleanup: boolean
  cleanupNeedsAConfirmation: true
  keepsCurrentVersionsAndBranches: true
  cannotShowAnotherTenantsUse: true
} {
  return {
    groups: ['items', 'versions', 'conflicts'],
    listsItemNames: false,
    offersOldVersionCleanup: input.hasItems,
    cleanupNeedsAConfirmation: true,
    keepsCurrentVersionsAndBranches: true,
    cannotShowAnotherTenantsUse: true,
  }
}

/** ENC-764: a store that is full because of conflicts. */
export function conflictsGroup(input: { branchRemoved: boolean }): {
  showsBranchSpace: true
  offersTheConflictList: true
  freesSpaceOnlyWhenTheBranchIsRemoved: boolean
  removesBranchesOnItsOwn: false
  versionCleanupTouchesBranches: false
} {
  return {
    showsBranchSpace: true,
    offersTheConflictList: true,
    freesSpaceOnlyWhenTheBranchIsRemoved: input.branchRemoved,
    removesBranchesOnItsOwn: false,
    versionCleanupTouchesBranches: false,
  }
}

/** ENC-765: a write that fits but leaves no room to delete. */
export function reserve(input: { writeBytes: number; freeBytes: number }): {
  refused: boolean
  reason: 'reserve'
  reserveBytes: number
  statedInTheHelp: true
  appliesPerStore: true
  anotherTenantCanConsumeIt: true
} {
  return {
    refused: input.freeBytes < input.writeBytes + RESERVE_BYTES,
    reason: 'reserve',
    reserveBytes: RESERVE_BYTES,
    statedInTheHelp: true,
    appliesPerStore: true,
    anotherTenantCanConsumeIt: true,
  }
}

/** ENC-766: a full store on a device that cannot sync. */
export function deviceThatCannotSync(input: { localQueueBytes: number }): {
  localReadsWork: true
  acceptsLocalWritesUpToTheCap: boolean
  marksTheItemAsWaiting: true
  queueCapBytes: number
  losesQueuedChangesIfTheLocalVaultIsLost: true
} {
  return {
    localReadsWork: true,
    acceptsLocalWritesUpToTheCap: input.localQueueBytes < LOCAL_QUEUE_CAP_BYTES,
    marksTheItemAsWaiting: true,
    queueCapBytes: LOCAL_QUEUE_CAP_BYTES,
    losesQueuedChangesIfTheLocalVaultIsLost: true,
  }
}

/** ENC-767: a full store and a hold. */
export function holdOnAFullStore(input: { holdReleased: boolean }): {
  namesHeldItemsWithSizes: true
  listsNames: false
  offersTheHoldsList: true
  removesAHeldItemToFreeRoom: false
  recordsASkippedCleanup: true
  releaseIsTheOnlyRemedy: true
  heldItemSurvivesCleanup: boolean
} {
  return {
    namesHeldItemsWithSizes: true,
    listsNames: false,
    offersTheHoldsList: true,
    removesAHeldItemToFreeRoom: false,
    recordsASkippedCleanup: true,
    releaseIsTheOnlyRemedy: true,
    heldItemSurvivesCleanup: !input.holdReleased,
  }
}

/** ENC-768: a full store during a vault move. */
export function moveIntoAFullStore(input: { freeBytes: number; sourceBytes: number }): {
  needsTwoCopiesPlusReserve: true
  totalNeeded: number
  failedMoveLeavesTheSourceReadable: true
  removesThePartialDestination: true
  halfFullStoreCanComplete: boolean
} {
  const total = input.sourceBytes * 2 + RESERVE_BYTES
  return {
    needsTwoCopiesPlusReserve: true,
    totalNeeded: total,
    failedMoveLeavesTheSourceReadable: true,
    removesThePartialDestination: true,
    halfFullStoreCanComplete: input.freeBytes >= total,
  }
}
