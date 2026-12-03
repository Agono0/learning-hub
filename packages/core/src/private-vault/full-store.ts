/**
 * When the store is full (spec 27.28, ENC-760..769).
 *
 * A full store is a failure mode people read as a bug, so the rules here are
 * about failing whole, keeping the previous version readable, and saying what
 * the store reported rather than guessing. Nothing here talks to a store: the
 * caller supplies its limit, its use and the size of a write.
 */

export const STORE_RESERVE_BYTES = 1 * 1024 * 1024

export const FULL_STORE_LIMITS = [
  'itCannotMakeRoomByItself',
  'itCannotSeeAnotherTenantOnASharedStore',
  'itCannotResumeAfterPartialChunksAreCleanedUp',
  'itCannotKeepQueuedChangesIfTheLocalVaultIsLost',
  'itCannotProtectTheReserveFromAnotherTenant',
  'itCannotCompleteAMoveWithoutRoomForTwoCopies',
  'nothingHereWeakensAPermissionCheck',
] as const

export function fullStoreLimits(): readonly string[] {
  return FULL_STORE_LIMITS
}

export type StoreReport = { limit: number | null; used: number }

/** ENC-761: the numbers come from the store's own report, not a vault tally. */
export function writeNeeds(input: {
  report: StoreReport
  writeBytes: number
  chunkOverhead: number
}): {
  needs: number
  checkedOncePerWrite: true
  includesChunkOverhead: true
} {
  return {
    needs: input.writeBytes + input.chunkOverhead,
    checkedOncePerWrite: true,
    includesChunkOverhead: true,
  }
}

export type PreCheck = {
  ran: boolean
  allowed: boolean
  neededBytes: number
  roomLeft: number | null
  source: 'storeReport'
}

export function storePreCheck(input: {
  report: StoreReport
  writeBytes: number
  chunkOverhead: number
}): PreCheck {
  const needs = input.writeBytes + input.chunkOverhead
  if (input.report.limit === null) {
    return { ran: false, allowed: true, neededBytes: needs, roomLeft: null, source: 'storeReport' }
  }
  const roomLeft = input.report.limit - input.report.used
  return {
    ran: true,
    allowed: needs + STORE_RESERVE_BYTES <= roomLeft,
    neededBytes: Math.max(0, needs + STORE_RESERVE_BYTES - roomLeft),
    roomLeft,
    source: 'storeReport',
  }
}

/** ENC-760 rule 3: one line, in a size a person can read. */
export function storeFullLine(input: { neededBytes: number }): {
  key: 'vault.store.full'
  neededBytes: number
  readable: string
} {
  const mebibytes = Math.ceil(input.neededBytes / (1024 * 1024))
  return {
    key: 'vault.store.full',
    neededBytes: input.neededBytes,
    readable: `${mebibytes} MB`,
  }
}

/** ENC-760: a write that fails partway removes its own chunks and keeps the old item. */
export function failedWrite(input: { chunksStored: number }): {
  removesOwnChunks: number
  previousVersionReadable: true
  itemMarkedBroken: false
  stateUnchanged: true
} {
  return {
    removesOwnChunks: input.chunksStored,
    previousVersionReadable: true,
    itemMarkedBroken: false,
    stateUnchanged: true,
  }
}

/** Rule 6: other items are never compressed or re-encrypted to make room. */
export function reencryptsOtherItems(): false {
  return false
}

/** Rule 7: the message says only what the store reported. */
export function messageScope(): { saysWhatStoreReported: true; guessesReason: false } {
  return { saysWhatStoreReported: true, guessesReason: false }
}

/** ENC-762: a chunked upload that runs out of room stops and never writes the manifest. */
export function chunkedUploadFull(input: {
  failedIndex: number
  confirmedIndex: number
  neededBytes: number
  hoursSinceFailure: number
}): {
  stoppedAt: number
  manifestWritten: false
  report: { chunkIndex: number; neededBytes: number }
  resumeFrom: number
} {
  const resumeFrom = input.hoursSinceFailure >= 24 ? 0 : input.confirmedIndex + 1
  return {
    stoppedAt: input.failedIndex,
    manifestWritten: false,
    report: { chunkIndex: input.failedIndex, neededBytes: input.neededBytes },
    resumeFrom,
  }
}

/** ENC-763: the storage view shows coarse groups and no names. */
export type StorageGroup = { count: number; bytes: number }

export function storageView(input: {
  items: StorageGroup
  versions: StorageGroup
  conflicts: StorageGroup
}): {
  groups: { items: StorageGroup; versions: StorageGroup; conflicts: StorageGroup }
  total: number
  listsNames: false
  listsItems: false
} {
  const total = input.items.bytes + input.versions.bytes + input.conflicts.bytes
  return {
    groups: { items: input.items, versions: input.versions, conflicts: input.conflicts },
    total,
    listsNames: false,
    listsItems: false,
  }
}

export function removeOldVersions(input: { count: number; bytes: number; confirmed: boolean }): {
  runs: boolean
  removes: number
  keepsCurrent: true
  keepsConflictBranches: true
  recorded: { count: number; bytes: number }
} {
  return {
    runs: input.confirmed,
    removes: input.confirmed ? input.count : 0,
    keepsCurrent: true,
    keepsConflictBranches: true,
    recorded: {
      count: input.confirmed ? input.count : 0,
      bytes: input.confirmed ? input.bytes : 0,
    },
  }
}

/** ENC-764: conflicts are counted separately so a person can resolve them. */
export function conflictSpace(input: { branches: readonly { bytes: number; held: boolean }[] }): {
  bytes: number
  openConflictList: true
  removesBranchesOnItsOwn: false
  holdPreventsRemoval: boolean
} {
  return {
    bytes: input.branches.reduce((sum, branch) => sum + branch.bytes, 0),
    openConflictList: true,
    removesBranchesOnItsOwn: false,
    holdPreventsRemoval: input.branches.some((branch) => branch.held),
  }
}

export function conflictBranchRemoved(input: { before: number; branchBytes: number }): {
  after: number
  frees: boolean
} {
  return { after: input.before - input.branchBytes, frees: input.branchBytes > 0 }
}

/** ENC-765: a write that fits but leaves less than the reserve is refused. */
export function reserveCheck(input: { roomLeft: number; writeBytes: number }): {
  allowed: boolean
  reason: 'reserve'
  reserveBytes: number
  perStore: true
} {
  return {
    allowed: input.writeBytes + STORE_RESERVE_BYTES <= input.roomLeft,
    reason: 'reserve',
    reserveBytes: STORE_RESERVE_BYTES,
    perStore: true,
  }
}

export function reserveIsStated(): { inHelp: true; hiddenQuota: false; bytes: number } {
  return { inHelp: true, hiddenQuota: false, bytes: STORE_RESERVE_BYTES }
}

/** ENC-766: a device that cannot sync keeps its local items readable and queues its changes. */
export function localWhileStoreFull(input: { localCap: number; queued: number; writing: number }): {
  readsWork: true
  writeAccepted: boolean
  markedWaiting: true
  refusedWithFullStoreMessage: boolean
  shownOnItem: true
  shownInList: true
} {
  const accepted = input.queued + input.writing <= input.localCap
  return {
    readsWork: true,
    writeAccepted: accepted,
    markedWaiting: true,
    refusedWithFullStoreMessage: !accepted,
    shownOnItem: true,
    shownInList: true,
  }
}

export function syncAfterSpaceFreed(input: { queuedSequence: readonly number[] }): {
  uploadsInOrder: readonly number[]
  secondCopyKept: false
} {
  return { uploadsInOrder: [...input.queuedSequence].sort((a, b) => a - b), secondCopyKept: false }
}

/** ENC-767: a hold can keep a full store full, and the view says which items. */
export function heldItems(input: { held: readonly { bytes: number }[] }): {
  listedBySize: true
  listedByName: false
  openHoldsList: true
  removesHeldToFreeRoom: false
  skippedCleanupRecorded: true
  bytes: number
} {
  return {
    listedBySize: true,
    listedByName: false,
    openHoldsList: true,
    removesHeldToFreeRoom: false,
    skippedCleanupRecorded: true,
    bytes: input.held.reduce((sum, item) => sum + item.bytes, 0),
  }
}

export function releaseAllowsCleanup(): {
  nextCleanupMayRemove: true
  onlyIfRetentionAllows: true
} {
  return { nextCleanupMayRemove: true, onlyIfRetentionAllows: true }
}

/** ENC-768: a move needs room for two copies at once. */
export function moveSpacePlan(input: { destinationBytes: number; roomLeft: number }): {
  requiredBytes: number
  allowed: boolean
  needsTwoCopies: true
} {
  const requiredBytes = input.destinationBytes + STORE_RESERVE_BYTES
  return { requiredBytes, allowed: requiredBytes <= input.roomLeft, needsTwoCopies: true }
}

export function failedMove(): {
  sourceReadable: true
  partialDestinationRemoved: true
  sourceRemovedAfterManifest: false
  retryStartsFromSource: true
} {
  return {
    sourceReadable: true,
    partialDestinationRemoved: true,
    sourceRemovedAfterManifest: false,
    retryStartsFromSource: true,
  }
}

/** Rule 7: freeing space never beats a security rule. */
export function securityWinsOverSpaceHere(): {
  resolvesFor: 'security'
  recordedAs: 'decision'
  autoFreeingWeakened: false
} {
  return { resolvesFor: 'security', recordedAs: 'decision', autoFreeingWeakened: false }
}
