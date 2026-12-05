import { describe, expect, it } from 'vitest'
import {
  MAX_WORKSPACES_PER_DEVICE,
  USAGE_TOLERANCE_PERCENT,
  WORKSPACE_LIMITS,
  accessLost,
  appSwitcher,
  crossWorkspaceSearch,
  keyStoreEntries,
  removeWorkspace,
  storageAcrossVaults,
  switchWorkspace,
  workspaceLimits,
  workspaceVault,
} from '../src/private-vault'

describe('workspace limits', () => {
  it('states the five things several vaults on one device cannot do', () => {
    expect(workspaceLimits()).toEqual(WORKSPACE_LIMITS)
    expect(WORKSPACE_LIMITS.length).toBe(5)
    expect(WORKSPACE_LIMITS).toContain('oneKeyIsNeverReusedAcrossWorkspaces')
  })

  it('returns the same list on every call', () => {
    expect(workspaceLimits()).toBe(WORKSPACE_LIMITS)
  })
})

describe('workspaceVault', () => {
  it('gives each workspace its own key, store namespace and unlock state', () => {
    const vault = workspaceVault({ workspaces: 2 })
    expect(vault.ownVaultKey).toBe(true)
    expect(vault.ownDeviceKeyRecord).toBe(true)
    expect(vault.namespacedStore).toBe(true)
    expect(vault.ownDecryptedCache).toBe(true)
    expect(vault.ownUnlockState).toBe(true)
    expect(vault.signsOutOthers).toBe(false)
  })

  it('caps the device at ten workspaces', () => {
    expect(MAX_WORKSPACES_PER_DEVICE).toBe(10)
    expect(workspaceVault({ workspaces: 9 }).requiresRemovalBeyondTheLimit).toBe(false)
    expect(workspaceVault({ workspaces: 10 }).requiresRemovalBeyondTheLimit).toBe(true)
  })
})

describe('keyStoreEntries', () => {
  it('keeps one entry per workspace named by id', () => {
    const store = keyStoreEntries({ workspaces: 3 })
    expect(store.oneEntryPerWorkspace).toBe(true)
    expect(store.namedByWorkspaceId).toBe(true)
    expect(store.entryNamesRevealNoWorkspaceNames).toBe(true)
  })

  it('unwraps several with one gesture and never derives one key from another', () => {
    const store = keyStoreEntries({ workspaces: 3 })
    expect(store.oneGestureUnwrapsSeveral).toBe(true)
    expect(store.derivesOneKeyFromAnother).toBe(false)
    expect(keyStoreEntries({ workspaces: 1 }).oneGestureUnwrapsSeveral).toBe(false)
  })

  it('loses every wrapped key at once if the store is cleared', () => {
    const store = keyStoreEntries({ workspaces: 2 })
    expect(store.removingOneLeavesTheOthers).toBe(true)
    expect(store.clearingTheStoreLosesAllAtOnce).toBe(true)
  })
})

describe('crossWorkspaceSearch', () => {
  it('is scoped by default and searches only unlocked vaults', () => {
    const search = crossWorkspaceSearch({ crossEnabled: true, unlockedVaults: 2, lockedVaults: 1 })
    expect(search.defaultIsScopedToTheCurrentWorkspace).toBe(true)
    expect(search.crossIsASeparateAction).toBe(true)
    expect(search.searchesOnlyUnlockedVaults).toBe(true)
    expect(search.offByDefault).toBe(true)
  })

  it('never returns a locked item or a count from a locked vault', () => {
    const search = crossWorkspaceSearch({ crossEnabled: true, unlockedVaults: 1, lockedVaults: 2 })
    expect(search.returnsLockedItems).toBe(false)
    expect(search.returnsAMatchCountFromALockedVault).toBe(false)
    expect(search.saysHowManyWereNotSearched).toBe(true)
    expect(search.eachRowShowsItsWorkspaceName).toBe(true)
  })

  it('does not search at all when nothing is unlocked', () => {
    expect(
      crossWorkspaceSearch({ crossEnabled: true, unlockedVaults: 0, lockedVaults: 2 })
        .searchesOnlyUnlockedVaults,
    ).toBe(false)
  })
})

describe('switchWorkspace', () => {
  it('locks the first vault by default and can keep several open for a session', () => {
    expect(switchWorkspace({ keepSeveralOpen: false }).locksTheFirstByDefault).toBe(true)
    const open = switchWorkspace({ keepSeveralOpen: true })
    expect(open.locksTheFirstByDefault).toBe(false)
    expect(open.revertsAtTheNextStart).toBe(true)
    expect(open.showsBothLockStatesWhenBothAreOpen).toBe(true)
  })

  it('carries no clipboard, selection or search term across', () => {
    const switched = switchWorkspace({ keepSeveralOpen: false })
    expect(switched.carriesTheClipboardAcross).toBe(false)
    expect(switched.carriesASelectionOrSearchTerm).toBe(false)
    expect(switched.failedSwitchLeavesTheFirstOpen).toBe(true)
  })
})

describe('storageAcrossVaults', () => {
  it('shares the floor and shows sizes per workspace', () => {
    const storage = storageAcrossVaults({ deviceReportedBytes: 1000, shownBytes: 1000 })
    expect(storage.floorCheckedAgainstTheDevice).toBe(true)
    expect(storage.showsPerWorkspaceSizes).toBe(true)
    expect(storage.showsAnotherWorkspacesTitles).toBe(false)
    expect(storage.evictionIsPerVault).toBe(true)
  })

  it('never deletes another vaults data and trims history before refusing a save', () => {
    const storage = storageAcrossVaults({ deviceReportedBytes: 1000, shownBytes: 990 })
    expect(storage.deletesAnotherVaultsData).toBe(false)
    expect(storage.trimmingHistoryBeforeRefusingASave).toBe(true)
    expect(USAGE_TOLERANCE_PERCENT).toBe(5)
    expect(storage.withinTolerance).toBe(true)
  })

  it('flags a gap larger than five percent', () => {
    expect(
      storageAcrossVaults({ deviceReportedBytes: 1000, shownBytes: 900 }).withinTolerance,
    ).toBe(false)
  })
})

describe('removeWorkspace', () => {
  it('deletes only its own key, store, cache and queue', () => {
    const removed = removeWorkspace({ queued: 0, warnedAboutQueue: false })
    expect(removed.deletesItsKeyStoreCacheAndQueue).toBe(true)
    expect(removed.removesItsKeyStoreEntry).toBe(true)
    expect(removed.touchesOtherEntries).toBe(false)
    expect(removed.otherLockStatesUnchanged).toBe(true)
  })

  it('waits for the choice when writes are still queued', () => {
    expect(removeWorkspace({ queued: 3, warnedAboutQueue: false }).waitsForTheQueueChoice).toBe(
      true,
    )
    expect(removeWorkspace({ queued: 3, warnedAboutQueue: true }).waitsForTheQueueChoice).toBe(
      false,
    )
    expect(removeWorkspace({ queued: 0, warnedAboutQueue: true }).waitsForTheQueueChoice).toBe(
      false,
    )
  })

  it('can be added back with a new ceremony for that workspace only', () => {
    const removed = removeWorkspace({ queued: 0, warnedAboutQueue: false })
    expect(removed.canBeAddedBackWithANewCeremony).toBe(true)
    expect(removed.removalIsLocalAndSeparateFromDeviceRemoval).toBe(true)
  })
})

describe('accessLost', () => {
  it('deletes that workspace on every device and says so once', () => {
    const lost = accessLost({ queued: 0 })
    expect(lost.deletesThatWorkspaceOnEveryDevice).toBe(true)
    expect(lost.oneNoticeWithTheWorkspaceName).toBe(true)
    expect(lost.otherWorkspacesUntouched).toBe(true)
    expect(lost.disappearsAtTheNextStart).toBe(true)
  })

  it('drops unsent writes and counts them in the notice', () => {
    const lost = accessLost({ queued: 4 })
    expect(lost.dropsUnsentWrites).toBe(true)
    expect(lost.droppedWrites).toBe(4)
    expect(lost.recordsTheWorkspaceIdAndDate).toBe(true)
    expect(accessLost({ queued: 0 }).dropsUnsentWrites).toBe(false)
  })
})

describe('appSwitcher', () => {
  it('covers every vault screen with the same cover and no content', () => {
    const preview = appSwitcher({ workspacesOpen: 2 })
    expect(preview.coveredPerVaultScreen).toBe(true)
    expect(preview.coverBeforeContentOnResume).toBe(true)
    expect(preview.sameCoverForEveryVault).toBe(true)
    expect(preview.revealsNeitherWorkspaceNorItem).toBe(true)
  })

  it('cannot be turned off by the person', () => {
    expect(appSwitcher({ workspacesOpen: 1 }).personCanTurnItOff).toBe(false)
  })
})
