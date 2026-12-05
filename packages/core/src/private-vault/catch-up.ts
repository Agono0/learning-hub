/**
 * Coming back after a long absence (spec 27.38, ENC-370..379).
 *
 * A device that has been offline for weeks catches up from the sync log inside
 * a stated horizon, applies it in order in batches, and learns about key
 * changes before it applies anything. A device that was revoked stays revoked.
 * Nothing here reads a clock, decrypts a body or moves a byte: callers supply
 * the days offline, the sequence numbers and the sizes.
 */

export const OFFLINE_HORIZON_DAYS = 90
export const HORIZON_WARN_DAYS = [60, 85] as const
export const APPLY_BATCH_ENVELOPES = 200
export const APPLY_RETRIES = 3
export const QUEUE_MAX_WRITES = 5000
export const QUEUE_MAX_BYTES = 200 * 1024 * 1024
export const QUEUE_WARN_RATIO = 0.8
export const RECOVERY_VIEW_DAYS = 7
export const RESYNC_CHUNK_BYTES = 50 * 1024 * 1024
export const SUMMARY_NAMED_ITEMS = 5

export const CATCH_UP_LIMITS = [
  'aFullResyncCanTakeMinutesAndTheAppSaysSoFirst',
  'aDeviceRotatedOutOfTheWrapCannotRecoverItsOwnCopy',
  'aWriteDroppedAtTheQueueCapIsGoneAfterTheRecoveryView',
  'aConflictFromTheAbsenceNeedsAPersonToResolveIt',
  'aDeviceWithABadlyWrongClockCannotUseTheVaultUntilItIsFixed',
  'theHorizonIsAStorageDecisionAndCanChangeWithARelease',
] as const

export function catchUpLimits(): readonly string[] {
  return CATCH_UP_LIMITS
}

/** ENC-370: ninety days from the last fetched envelope, measured on the server clock. */
export function horizon(input: { daysOffline: number }): {
  horizonDays: number
  catchesUpFromTheLog: boolean
  needsFullResync: boolean
  warnsAtDays: readonly number[]
  warnsNow: boolean
  measuredOnServerClock: true
} {
  return {
    horizonDays: OFFLINE_HORIZON_DAYS,
    catchesUpFromTheLog: input.daysOffline <= OFFLINE_HORIZON_DAYS,
    needsFullResync: input.daysOffline > OFFLINE_HORIZON_DAYS,
    warnsAtDays: HORIZON_WARN_DAYS,
    warnsNow: HORIZON_WARN_DAYS.some((day) => input.daysOffline >= day),
    measuredOnServerClock: true,
  }
}

/** ENC-371: in order, in batches, resumable, and never opening a body. */
export function applyBatch(input: { sequenceGap: boolean; failedEnvelope: boolean }): {
  appliesInOrder: true
  batchSize: number
  gapStopsTheApply: boolean
  decryptsBodies: false
  retries: number
  failedEnvelopeMarked: boolean
  conflictsDoNotStopTheRest: true
  resumable: true
} {
  return {
    appliesInOrder: true,
    batchSize: APPLY_BATCH_ENVELOPES,
    gapStopsTheApply: input.sequenceGap,
    decryptsBodies: false,
    retries: APPLY_RETRIES,
    failedEnvelopeMarked: input.failedEnvelope,
    conflictsDoNotStopTheRest: true,
    resumable: true,
  }
}

/** ENC-372: the queue holds ciphertext only, under a cap with a warning near it. */
export function writeQueue(input: { writes: number; bytes: number }): {
  holdsCiphertextOnly: true
  maxWrites: number
  maxBytes: number
  warns: boolean
  atCap: boolean
  recoveryViewDays: number
  replaysInWriteOrder: true
  dropsOldestFirstWhenForced: true
} {
  const atCap = input.writes >= QUEUE_MAX_WRITES || input.bytes >= QUEUE_MAX_BYTES
  const nearCap =
    input.writes >= QUEUE_MAX_WRITES * QUEUE_WARN_RATIO ||
    input.bytes >= QUEUE_MAX_BYTES * QUEUE_WARN_RATIO
  return {
    holdsCiphertextOnly: true,
    maxWrites: QUEUE_MAX_WRITES,
    maxBytes: QUEUE_MAX_BYTES,
    warns: nearCap && !atCap,
    atCap,
    recoveryViewDays: RECOVERY_VIEW_DAYS,
    replaysInWriteOrder: true,
    dropsOldestFirstWhenForced: true,
  }
}

/** ENC-373: a returning device learns the key state before it applies anything. */
export function keyStateOnReturn(input: {
  revoked: boolean
  epochChanged: boolean
  canUnwrapNewKey: boolean
}): {
  fetchesKeyStateFirst: true
  canSync: boolean
  mustFetchNewWrap: boolean
  treatedAsRemoved: boolean
  offersExportBeforeWipe: boolean
  neverGuessesAnEpoch: true
} {
  const removed = input.revoked || (input.epochChanged && !input.canUnwrapNewKey)
  return {
    fetchesKeyStateFirst: true,
    canSync: !removed,
    mustFetchNewWrap: input.epochChanged && input.canUnwrapNewKey,
    treatedAsRemoved: removed,
    offersExportBeforeWipe: removed,
    neverGuessesAnEpoch: true,
  }
}

/** ENC-374: freshness is judged on the server time the response carried. */
export function drift(input: { driftMs: number }): {
  usesServerTime: true
  noticeShown: boolean
  blocksTheVault: boolean
  rewritesEnvelopeTimes: false
  asksAboutTheClockNotTheZone: true
} {
  const size = Math.abs(input.driftMs)
  return {
    usesServerTime: true,
    noticeShown: size > 5 * 60 * 1000,
    blocksTheVault: size > 24 * 60 * 60 * 1000,
    rewritesEnvelopeTimes: false,
    asksAboutTheClockNotTheZone: true,
  }
}

/** ENC-375: a resync that says its size first and can be cancelled or narrowed. */
export function resync(input: { incomingBytes: number; freeBytes: number }): {
  reportsSizeFirst: true
  refusesForRoom: boolean
  chunkBytes: number
  bodiesOnDemand: true
  resumableAfterCancel: true
  canSyncOnlyRecentDays: number
  offersWebClientWhenTooLarge: boolean
} {
  const needs = input.incomingBytes * 2
  return {
    reportsSizeFirst: true,
    refusesForRoom: input.freeBytes < needs,
    chunkBytes: RESYNC_CHUNK_BYTES,
    bodiesOnDemand: true,
    resumableAfterCancel: true,
    canSyncOnlyRecentDays: 30,
    offersWebClientWhenTooLarge: input.freeBytes < needs,
  }
}

/** ENC-376: the index moves with the store and says when it is incomplete. */
export function indexRebuild(input: { appliedSeq: number; headSeq: number }): {
  indexMovesWithTheStore: true
  incompleteLine: boolean
  rebuildsFromMetadata: true
  neverDecryptsBodies: true
  resumesFromLastIndexedSequence: true
} {
  return {
    indexMovesWithTheStore: true,
    incompleteLine: input.appliedSeq < input.headSeq,
    rebuildsFromMetadata: true,
    neverDecryptsBodies: true,
    resumesFromLastIndexedSequence: true,
  }
}

/** ENC-377: access lost during the absence is gone before it can be opened. */
export function sharedVaultCatchUp(input: { accessLost: boolean }): {
  removesLocally: boolean
  removesBeforeItCanBeOpened: boolean
  leavesALineForOneSession: boolean
  fetchesTheNewWrapForLaterEnvelopes: true
  showsLockedWithRetryRatherThanAnError: true
} {
  return {
    removesLocally: input.accessLost,
    removesBeforeItCanBeOpened: input.accessLost,
    leavesALineForOneSession: input.accessLost,
    fetchesTheNewWrapForLaterEnvelopes: true,
    showsLockedWithRetryRatherThanAnError: true,
  }
}

/** ENC-378: one summary of what changed, in counts and a few titles. */
export function catchUpSummary(input: {
  changed: number
  added: number
  removed: number
  conflicts: number
  queued: number
  deviceRemoved: boolean
}): {
  counts: { changed: number; added: number; removed: number; conflicts: number; queued: number }
  namesUpTo: number
  namedItems: number
  statesKeyChange: true
  deviceRemovedIsTheOnlyThingShown: boolean
  oncePerCatchUp: true
  titlesOnlyNoContent: true
} {
  return {
    counts: {
      changed: input.changed,
      added: input.added,
      removed: input.removed,
      conflicts: input.conflicts,
      queued: input.queued,
    },
    namesUpTo: SUMMARY_NAMED_ITEMS,
    namedItems: Math.min(SUMMARY_NAMED_ITEMS, input.changed + input.added),
    statesKeyChange: true,
    deviceRemovedIsTheOnlyThingShown: input.deviceRemoved,
    oncePerCatchUp: true,
    titlesOnlyNoContent: true,
  }
}
