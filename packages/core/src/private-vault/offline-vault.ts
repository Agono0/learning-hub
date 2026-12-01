/**
 * A vault opened with no network (spec 27.91, ENC-900..909).
 *
 * With no network the vault unlocks against the local copy and shows when that
 * copy was last synced. Offline means no new grants, no remote lock and no merge of
 * two edits.
 */

export const OFFLINE_VAULT_LIMITS = [
  'cannotShowAnythingNewerThanTheLastSync',
  'cannotGrantAccessShareOrAcceptAnInvitation',
  'cannotApplyARemoteLockOrADeviceRemovalUntilTheNextSync',
  'cannotMergeTwoOfflineEdits',
  'cannotKeepAnUnboundedQueue',
  'cannotOpenOnADeviceThatNeverSynced',
] as const

export const OFFLINE_QUEUE_CAP = 500
export const OFFLINE_QUEUE_WARN_RATIO = 0.8

export function offlineVaultLimits(): readonly string[] {
  return OFFLINE_VAULT_LIMITS
}

/** ENC-900: an offline unlock opens the local copy. */
export function offlineUnlock(input: { hasLocalCopy: boolean; keyCorrect: boolean }): {
  opens: boolean
  saysOffline: true
  showsTheLastSyncTime: true
  checksTheKeyLocally: true
  recordsALocalEvent: true
} {
  return {
    opens: input.hasLocalCopy && input.keyCorrect,
    saysOffline: true,
    showsTheLastSyncTime: true,
    checksTheKeyLocally: true,
    recordsALocalEvent: true,
  }
}

/** ENC-901: an offline device that never synced. */
export function neverSynced(): {
  canUnlockOffline: false
  needsOneOnlineSignIn: true
  keepsAPartialCopy: false
  namesTheOtherDevices: true
} {
  return {
    canUnlockOffline: false,
    needsOneOnlineSignIn: true,
    keepsAPartialCopy: false,
    namesTheOtherDevices: true,
  }
}

/** ENC-902: an edit made offline. */
export function offlineEdit(input: { baseVersion: number; itemVersion: number }): {
  entryFields: readonly string[]
  encryptedBeforeWriting: true
  applies: boolean
  becomesAConflict: boolean
  showsALocalMarker: boolean
} {
  const applies = input.baseVersion === input.itemVersion
  return {
    entryFields: ['itemId', 'changes', 'baseVersion', 'time'],
    encryptedBeforeWriting: true,
    applies,
    becomesAConflict: !applies,
    showsALocalMarker: true,
  }
}

/** ENC-903: two offline edits of one item. */
export function twoOfflineEdits(): {
  appliedInTimeOrder: true
  theSecondBecomesAConflict: true
  mergesOneField: false
  versionIsPerItem: true
  conflictViewShowsBoth: true
} {
  return {
    appliedInTimeOrder: true,
    theSecondBecomesAConflict: true,
    mergesOneField: false,
    versionIsPerItem: true,
    conflictViewShowsBoth: true,
  }
}

/** ENC-904: an item created offline. */
export function itemCreatedOffline(input: { synced: boolean }): {
  hasALocalId: true
  localIdPrefixIsReserved: true
  realIdAfterSync: boolean
  shareable: boolean
  referencesResolveThroughTheMap: true
} {
  return {
    hasALocalId: true,
    localIdPrefixIsReserved: true,
    realIdAfterSync: input.synced,
    shareable: input.synced,
    referencesResolveThroughTheMap: true,
  }
}

/** ENC-905: a queue that grows while offline. */
export function queueSize(input: { entries: number }): {
  shownInTheBanner: boolean
  warns: boolean
  refusesNewEdits: boolean
  cap: number
  discardingNeedsAConfirmation: true
} {
  return {
    shownInTheBanner: input.entries > 0,
    warns: input.entries >= OFFLINE_QUEUE_CAP * OFFLINE_QUEUE_WARN_RATIO,
    refusesNewEdits: input.entries >= OFFLINE_QUEUE_CAP,
    cap: OFFLINE_QUEUE_CAP,
    discardingNeedsAConfirmation: true,
  }
}

/** ENC-906: a sync that starts while the queue drains. */
export function drain(input: { failedEntry: boolean }): {
  appliesInTimeOrder: true
  newEditsWaitForTheNextPass: true
  aFailedEntryStopsTheDrain: boolean
  reportsAppliedConflictedAndRemaining: true
  resumesFromTheFirstUnapplied: true
  atomicAcrossEntries: false
} {
  return {
    appliesInTimeOrder: true,
    newEditsWaitForTheNextPass: true,
    aFailedEntryStopsTheDrain: input.failedEntry,
    reportsAppliedConflictedAndRemaining: true,
    resumesFromTheFirstUnapplied: true,
    atomicAcrossEntries: false,
  }
}

/** ENC-907: a share made offline. */
export function shareOffline(): {
  offered: false
  storesAQueuedShare: false
  readingAndEditingStillWork: true
  namesTheNetworkAsTheReason: true
} {
  return {
    offered: false,
    storesAQueuedShare: false,
    readingAndEditingStillWork: true,
    namesTheNetworkAsTheReason: true,
  }
}

/** ENC-908: an offline vault that is locked by policy. */
export function lockOffline(input: { kind: 'idle' | 'remote-removal' }): {
  worksOffline: boolean
  appliesAtTheNextSync: boolean
  theBannerSaysItWasNotChecked: boolean
} {
  const local = input.kind === 'idle'
  return {
    worksOffline: local,
    appliesAtTheNextSync: !local,
    theBannerSaysItWasNotChecked: !local,
  }
}
