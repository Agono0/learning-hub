/**
 * When the service is unreachable (spec 27.28, ENC-430..439).
 *
 * Unlocking, reading a cached item, editing and searching are local, so an
 * outage is a state the app reports rather than a wall it hits. These rules
 * say what waits, what does not, how a resume orders itself, and what local
 * first cannot promise. Callers supply times and counts; nothing here calls a
 * network.
 */

export const OFFLINE_BACKOFF_AFTER_MS = 15 * 60 * 1000
export const LONG_OUTAGE_MS = 24 * 60 * 60 * 1000
export const CACHED_KEY_STATE_MAX_DAYS = 30
export const WAITING_LIST_CAP = 200
export const HEALTH_CACHE_MS = 60 * 1000
export const SPINNER_MAX_MS = 10 * 1000
export const SUPPORT_BUNDLE_CAP_BYTES = 1024 * 1024

export const OUTAGE_LIMITS = [
  'aNeverUnlockedDeviceCannotStart',
  'aRemoteOnlyItemCannotBeRead',
  'sharingWithSomeoneNewCannotHappen',
  'aRevokedDeviceLearnsAtResume',
  'aConflictNeedsAPersonAfterResume',
  'noEncryptionRuleIsLowered',
  'noRecoveryTimeIsPromised',
] as const

export function outageLimits(): readonly string[] {
  return OUTAGE_LIMITS
}

/** ENC-430: the vault works with no service and says it is offline. */
export function worksOffline(): {
  unlock: true
  cachedItemOpens: true
  editQueues: true
  localSearch: true
  showsOfflineInOnePlace: true
  showsLastSync: true
  blocksTheList: false
} {
  return {
    unlock: true,
    cachedItemOpens: true,
    editQueues: true,
    localSearch: true,
    showsOfflineInOnePlace: true,
    showsLastSync: true,
    blocksTheList: false,
  }
}

export function remoteOnlyRow(): { needsConnection: true; showsError: false } {
  return { needsConnection: true, showsError: false }
}

export function firstUnlockNeedsService(): {
  offlineUnlock: false
  reason: 'ceremonyNeedsService'
} {
  return { offlineUnlock: false, reason: 'ceremonyNeedsService' }
}

/** ENC-431: a device with no key state works with what it has, then stops. */
export type CachedKeyState = { epoch: number; generation: number; ageDays: number }

export function cachedKeyState(input: CachedKeyState): {
  usable: boolean
  treatedAsUnknown: boolean
  epoch: number | null
  generation: number | null
} {
  if (input.ageDays > CACHED_KEY_STATE_MAX_DAYS) {
    return { usable: false, treatedAsUnknown: true, epoch: null, generation: null }
  }
  return { usable: true, treatedAsUnknown: false, epoch: input.epoch, generation: input.generation }
}

export function itemFromUnknownEpoch(input: { itemEpoch: number; heldEpochs: readonly number[] }): {
  opens: boolean
  message: 'vault.outage.needsConnection' | null
} {
  const opens = input.heldEpochs.includes(input.itemEpoch)
  return { opens, message: opens ? null : 'vault.outage.needsConnection' }
}

export function deviceStatusWhileOffline(): {
  claimsActive: false
  status: 'unknown'
  oneLineOnly: true
} {
  return { claimsActive: false, status: 'unknown', oneLineOnly: true }
}

export function localWriteDuringOutage(input: { epoch: number }): {
  allowed: true
  envelopeRecordsEpoch: number
} {
  return { allowed: true, envelopeRecordsEpoch: input.epoch }
}

/** ENC-434 rule 1 and 2: key state before the queue, so a revoked device stops first. */
export function reconnectionOrder(): readonly ['keyState', 'writeQueue', 'catchUp'] {
  return ['keyState', 'writeQueue', 'catchUp']
}

/** ENC-432: each feature is local or waiting, and the app says which. */
export const LOCAL_ACTIONS = [
  'unlock',
  'openCachedItem',
  'edit',
  'searchLocalIndex',
  'compareLocalVersions',
  'makeRoom',
] as const

export const WAITING_ACTIONS = [
  'sync',
  'fetchRemoteItem',
  'fetchVersionBody',
  'shareWithSomeoneNew',
  'changeVaultSettings',
] as const

export function localActions(): readonly string[] {
  return LOCAL_ACTIONS
}

export function waitingActions(): readonly string[] {
  return WAITING_ACTIONS
}

export type WaitingEntry = { action: string; itemId: string }

export function waitingList(input: { entries: readonly WaitingEntry[] }): {
  shown: readonly WaitingEntry[]
  summarised: number
  cap: number
  dropsSilently: false
} {
  const over = Math.max(0, input.entries.length - WAITING_LIST_CAP)
  return {
    shown: input.entries.slice(0, WAITING_LIST_CAP),
    summarised: over,
    cap: WAITING_LIST_CAP,
    dropsSilently: false,
  }
}

export function waitingOutcome(input: { succeeded: boolean }): {
  cleared: boolean
  keptWithReason: boolean
  shownAsFailed: false
} {
  return {
    cleared: input.succeeded,
    keptWithReason: !input.succeeded,
    shownAsFailed: false,
  }
}

/** ENC-433: telling an outage from an error. */
export type FailureKind = 'network' | 'serviceError' | 'refused'

export function failureCopy(kind: FailureKind): {
  key: string
  nextStep: 'wait' | 'retry' | 'contactSupport'
} {
  if (kind === 'network') {
    return { key: 'vault.outage.network', nextStep: 'wait' }
  }
  if (kind === 'serviceError') {
    return { key: 'vault.outage.serviceTrouble', nextStep: 'retry' }
  }
  return { key: 'vault.outage.refused', nextStep: 'contactSupport' }
}

export function serviceErrorPersists(input: { attempts: number }): {
  statusLine: boolean
  sourcedFromHealth: true
  cachedForMs: number
} {
  return {
    statusLine: input.attempts >= 3,
    sourcedFromHealth: true,
    cachedForMs: HEALTH_CACHE_MS,
  }
}

export function refusedIsNeverNetwork(): {
  describedAsNetwork: false
  wouldHideSecurityEvent: true
} {
  return { describedAsNetwork: false, wouldHideSecurityEvent: true }
}

export function spinnerRule(input: { waitedMs: number }): {
  messageAfterMs: number
  wayOut: true
  spinsForever: false
} {
  return { messageAfterMs: SPINNER_MAX_MS, wayOut: true, spinsForever: false }
}

/** ENC-434: the resume runs in the background and restarts from the failed step. */
export function resumeStepFailure(input: { failedStep: number; steps: number }): {
  stops: true
  retriesWithBackoff: true
  restartsFrom: number
  restartsFromBeginning: false
} {
  return {
    stops: true,
    retriesWithBackoff: true,
    restartsFrom: Math.min(input.failedStep, input.steps - 1),
    restartsFromBeginning: false,
  }
}

export function resumeCompletion(input: { ranMs: number }): {
  oneNotice: true
  showsCatchUpSummary: boolean
  modalBlocks: false
} {
  return {
    oneNotice: true,
    showsCatchUpSummary: input.ranMs > 30_000,
    modalBlocks: false,
  }
}

/** ENC-435: a long outage backs off and says how long it has been. */
export function outageBackoff(input: { offlineMs: number }): {
  intervalMs: number
  saysNotSyncedInADay: boolean
  deletesCachedItems: false
} {
  const backedOff = input.offlineMs > OFFLINE_BACKOFF_AFTER_MS
  return {
    intervalMs: backedOff ? 60_000 : 5_000,
    saysNotSyncedInADay: input.offlineMs > LONG_OUTAGE_MS,
    deletesCachedItems: false,
  }
}

export function outageLog(input: { startedAt: number; endedAt: number }): {
  start: number
  end: number
  includesContent: false
} {
  return { start: input.startedAt, end: input.endedAt, includesContent: false }
}

/** ENC-436: a key ceremony that fails partway leaves a known state. */
export type CeremonyMarker = { finished: boolean; serviceConfirmed: boolean }

export function ceremonyRestart(input: { marker: CeremonyMarker }): {
  deletesPartialKeyMaterial: boolean
  canCreateItem: false
  message: { key: 'vault.outage.ceremonyUnfinished' } | null
} {
  if (input.marker.finished) {
    return { deletesPartialKeyMaterial: false, canCreateItem: false, message: null }
  }
  return {
    deletesPartialKeyMaterial: true,
    canCreateItem: false,
    message: { key: 'vault.outage.ceremonyUnfinished' },
  }
}

export function ceremonyRegistrationRetry(input: {
  marker: CeremonyMarker
  sameDeviceId: boolean
}): {
  retriesOnNextStart: boolean
  idempotent: true
  devicesCreated: number
  clearsMarkerOnlyAfterConfirmation: true
} {
  const retries = input.marker.finished && !input.marker.serviceConfirmed
  return {
    retriesOnNextStart: retries,
    idempotent: true,
    devicesCreated: input.sameDeviceId ? 1 : 2,
    clearsMarkerOnlyAfterConfirmation: true,
  }
}

/** ENC-437: in a shared vault an outage means an older copy, and the app says so. */
export function sharedItemOffline(): {
  showsLastSyncedTime: true
  markerOnEverySharedItem: true
  editingAllowed: true
  claimsUpToDate: false
} {
  return {
    showsLastSyncedTime: true,
    markerOnEverySharedItem: true,
    editingAllowed: true,
    claimsUpToDate: false,
  }
}

export function accessLostDuringOutage(): { learnedAtResume: true; removedThen: true } {
  return { learnedAtResume: true, removedThen: true }
}

/** ENC-438: support during an outage, without anything that would break the vault. */
export function supportBundle(): {
  generatedLocally: true
  worksOffline: true
  capBytes: number
  listsExclusions: true
  includesContent: false
  asksForPinOrKey: false
  includes: readonly string[]
} {
  return {
    generatedLocally: true,
    worksOffline: true,
    capBytes: SUPPORT_BUNDLE_CAP_BYTES,
    listsExclusions: true,
    includesContent: false,
    asksForPinOrKey: false,
    includes: ['lastSyncTime', 'queueCount', 'offlineState', 'outageLogLines', 'mode', 'totalSize'],
  }
}

export function shortCode(): { onScreen: true; mapsToSameFields: true; includesContent: false } {
  return { onScreen: true, mapsToSameFields: true, includesContent: false }
}
