/**
 * Several workspaces on one device (spec 27.45, ENC-440..447).
 *
 * Each workspace has its own vault key, its own store namespace and its own
 * unlock state, and one key store holds one wrapped key per workspace. Search
 * is scoped by default, switching locks the first vault by default, the free
 * space floor is shared, and removing one workspace leaves the others working.
 * Nothing here unlocks, deletes or searches: callers supply the workspace list,
 * the counts and the lock states.
 */

export const MAX_WORKSPACES_PER_DEVICE = 10
export const USAGE_TOLERANCE_PERCENT = 5

export const WORKSPACE_LIMITS = [
  'oneKeyIsNeverReusedAcrossWorkspaces',
  'aClearedKeyStoreLosesEveryWrappedKeyAtOnce',
  'aCrossWorkspaceCopyNeedsTheCopyActionAndItsChecks',
  'aPersonRemovedFromAWorkspaceGetsNoHistoryFromBefore',
  'theDeviceTotalIsSharedAndNotOwnedByOneWorkspace',
] as const

export function workspaceLimits(): readonly string[] {
  return WORKSPACE_LIMITS
}

/** ENC-440: one vault per workspace, and nothing shared between them. */
export function workspaceVault(input: { workspaces: number }): {
  ownVaultKey: true
  ownDeviceKeyRecord: true
  namespacedStore: true
  ownDecryptedCache: true
  ownUnlockState: true
  maxWorkspaces: number
  requiresRemovalBeyondTheLimit: boolean
  signsOutOthers: false
} {
  return {
    ownVaultKey: true,
    ownDeviceKeyRecord: true,
    namespacedStore: true,
    ownDecryptedCache: true,
    ownUnlockState: true,
    maxWorkspaces: MAX_WORKSPACES_PER_DEVICE,
    requiresRemovalBeyondTheLimit: input.workspaces >= MAX_WORKSPACES_PER_DEVICE,
    signsOutOthers: false,
  }
}

/** ENC-441: one key store, several entries, one authentication gesture. */
export function keyStoreEntries(input: { workspaces: number }): {
  oneEntryPerWorkspace: true
  namedByWorkspaceId: true
  oneGestureUnwrapsSeveral: boolean
  derivesOneKeyFromAnother: false
  removingOneLeavesTheOthers: true
  entryNamesRevealNoWorkspaceNames: true
  clearingTheStoreLosesAllAtOnce: true
} {
  return {
    oneEntryPerWorkspace: true,
    namedByWorkspaceId: true,
    oneGestureUnwrapsSeveral: input.workspaces > 1,
    derivesOneKeyFromAnother: false,
    removingOneLeavesTheOthers: true,
    entryNamesRevealNoWorkspaceNames: true,
    clearingTheStoreLosesAllAtOnce: true,
  }
}

/** ENC-442: search is scoped by default and never merges a locked vault. */
export function crossWorkspaceSearch(input: {
  crossEnabled: boolean
  unlockedVaults: number
  lockedVaults: number
}): {
  defaultIsScopedToTheCurrentWorkspace: true
  crossIsASeparateAction: true
  searchesOnlyUnlockedVaults: boolean
  saysHowManyWereNotSearched: boolean
  returnsLockedItems: false
  returnsAMatchCountFromALockedVault: false
  eachRowShowsItsWorkspaceName: true
  offByDefault: true
} {
  return {
    defaultIsScopedToTheCurrentWorkspace: true,
    crossIsASeparateAction: true,
    searchesOnlyUnlockedVaults: input.crossEnabled && input.unlockedVaults > 0,
    saysHowManyWereNotSearched: input.lockedVaults > 0,
    returnsLockedItems: false,
    returnsAMatchCountFromALockedVault: false,
    eachRowShowsItsWorkspaceName: true,
    offByDefault: true,
  }
}

/** ENC-443: switching locks the first vault by default and carries nothing across. */
export function switchWorkspace(input: { keepSeveralOpen: boolean }): {
  locksTheFirstByDefault: boolean
  canKeepSeveralOpenForTheSession: boolean
  revertsAtTheNextStart: true
  showsBothLockStatesWhenBothAreOpen: boolean
  carriesTheClipboardAcross: false
  carriesASelectionOrSearchTerm: false
  failedSwitchLeavesTheFirstOpen: true
} {
  return {
    locksTheFirstByDefault: !input.keepSeveralOpen,
    canKeepSeveralOpenForTheSession: input.keepSeveralOpen,
    revertsAtTheNextStart: true,
    showsBothLockStatesWhenBothAreOpen: input.keepSeveralOpen,
    carriesTheClipboardAcross: false,
    carriesASelectionOrSearchTerm: false,
    failedSwitchLeavesTheFirstOpen: true,
  }
}

/** ENC-444: a shared floor, per workspace sizes, and no cross workspace deletion. */
export function storageAcrossVaults(input: { deviceReportedBytes: number; shownBytes: number }): {
  floorCheckedAgainstTheDevice: true
  showsPerWorkspaceSizes: true
  showsAnotherWorkspacesTitles: false
  trimmingHistoryBeforeRefusingASave: true
  deletesAnotherVaultsData: false
  evictionIsPerVault: true
  withinTolerance: boolean
} {
  const gap = input.deviceReportedBytes - input.shownBytes
  return {
    floorCheckedAgainstTheDevice: true,
    showsPerWorkspaceSizes: true,
    showsAnotherWorkspacesTitles: false,
    trimmingHistoryBeforeRefusingASave: true,
    deletesAnotherVaultsData: false,
    evictionIsPerVault: true,
    withinTolerance: Math.abs(gap) <= (input.deviceReportedBytes * USAGE_TOLERANCE_PERCENT) / 100,
  }
}

/** ENC-445: removing one workspace deletes only its own keys and store. */
export function removeWorkspace(input: { queued: number; warnedAboutQueue: boolean }): {
  deletesItsKeyStoreCacheAndQueue: true
  waitsForTheQueueChoice: boolean
  otherLockStatesUnchanged: true
  removesItsKeyStoreEntry: true
  touchesOtherEntries: false
  canBeAddedBackWithANewCeremony: true
  removalIsLocalAndSeparateFromDeviceRemoval: true
} {
  return {
    deletesItsKeyStoreCacheAndQueue: true,
    waitsForTheQueueChoice: input.queued > 0 && !input.warnedAboutQueue,
    otherLockStatesUnchanged: true,
    removesItsKeyStoreEntry: true,
    touchesOtherEntries: false,
    canBeAddedBackWithANewCeremony: true,
    removalIsLocalAndSeparateFromDeviceRemoval: true,
  }
}

/** ENC-446: losing access removes that workspace everywhere and says so once. */
export function accessLost(input: { queued: number }): {
  deletesThatWorkspaceOnEveryDevice: true
  oneNoticeWithTheWorkspaceName: boolean
  dropsUnsentWrites: boolean
  droppedWrites: number
  otherWorkspacesUntouched: true
  disappearsAtTheNextStart: true
  recordsTheWorkspaceIdAndDate: true
} {
  return {
    deletesThatWorkspaceOnEveryDevice: true,
    oneNoticeWithTheWorkspaceName: true,
    dropsUnsentWrites: input.queued > 0,
    droppedWrites: input.queued,
    otherWorkspacesUntouched: true,
    disappearsAtTheNextStart: true,
    recordsTheWorkspaceIdAndDate: true,
  }
}

/** ENC-447: the app switcher preview never shows vault content. */
export function appSwitcher(input: { workspacesOpen: number }): {
  coveredPerVaultScreen: true
  coverBeforeContentOnResume: true
  sameCoverForEveryVault: true
  personCanTurnItOff: false
  revealsNeitherWorkspaceNorItem: boolean
} {
  return {
    coveredPerVaultScreen: true,
    coverBeforeContentOnResume: true,
    sameCoverForEveryVault: true,
    personCanTurnItOff: false,
    revealsNeitherWorkspaceNorItem: input.workspacesOpen > 0,
  }
}
