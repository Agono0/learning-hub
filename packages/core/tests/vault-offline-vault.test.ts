import { describe, expect, it } from 'vitest'
import {
  OFFLINE_QUEUE_CAP,
  OFFLINE_VAULT_LIMITS,
  drain,
  itemCreatedOffline,
  lockOffline,
  neverSynced,
  offlineEdit,
  offlineUnlock,
  offlineVaultLimits,
  queueSize,
  shareOffline,
  twoOfflineEdits,
} from '../src/private-vault'

describe('offline vault limits', () => {
  it('states the six things an offline vault cannot promise', () => {
    expect(offlineVaultLimits()).toEqual(OFFLINE_VAULT_LIMITS)
    expect(OFFLINE_VAULT_LIMITS.length).toBe(6)
    expect(OFFLINE_QUEUE_CAP).toBe(500)
  })
})

describe('offlineUnlock', () => {
  it('opens the local copy with the right key', () => {
    const open = offlineUnlock({ hasLocalCopy: true, keyCorrect: true })
    expect(open.opens).toBe(true)
    expect(open.saysOffline).toBe(true)
    expect(open.showsTheLastSyncTime).toBe(true)
    expect(open.checksTheKeyLocally).toBe(true)
    expect(open.recordsALocalEvent).toBe(true)
  })

  it('refuses a wrong key and a device with no copy', () => {
    expect(offlineUnlock({ hasLocalCopy: true, keyCorrect: false }).opens).toBe(false)
    expect(offlineUnlock({ hasLocalCopy: false, keyCorrect: true }).opens).toBe(false)
  })
})

describe('neverSynced', () => {
  it('needs one online sign in and keeps no partial copy', () => {
    const fresh = neverSynced()
    expect(fresh.canUnlockOffline).toBe(false)
    expect(fresh.needsOneOnlineSignIn).toBe(true)
    expect(fresh.keepsAPartialCopy).toBe(false)
    expect(fresh.namesTheOtherDevices).toBe(true)
  })
})

describe('offlineEdit', () => {
  it('applies when the base version still matches', () => {
    const applies = offlineEdit({ baseVersion: 4, itemVersion: 4 })
    expect(applies.applies).toBe(true)
    expect(applies.becomesAConflict).toBe(false)
    expect(applies.encryptedBeforeWriting).toBe(true)
    expect(applies.showsALocalMarker).toBe(true)
    expect(applies.entryFields).toEqual(['itemId', 'changes', 'baseVersion', 'time'])
  })

  it('becomes a conflict on a moved version', () => {
    const moved = offlineEdit({ baseVersion: 3, itemVersion: 4 })
    expect(moved.applies).toBe(false)
    expect(moved.becomesAConflict).toBe(true)
  })
})

describe('twoOfflineEdits', () => {
  it('makes the second edit a conflict and never merges', () => {
    const two = twoOfflineEdits()
    expect(two.appliedInTimeOrder).toBe(true)
    expect(two.theSecondBecomesAConflict).toBe(true)
    expect(two.mergesOneField).toBe(false)
    expect(two.versionIsPerItem).toBe(true)
    expect(two.conflictViewShowsBoth).toBe(true)
  })
})

describe('itemCreatedOffline', () => {
  it('gets a real id and becomes shareable after a sync', () => {
    const unsynced = itemCreatedOffline({ synced: false })
    expect(unsynced.hasALocalId).toBe(true)
    expect(unsynced.realIdAfterSync).toBe(false)
    expect(unsynced.shareable).toBe(false)
    expect(unsynced.localIdPrefixIsReserved).toBe(true)
    expect(unsynced.referencesResolveThroughTheMap).toBe(true)
    const synced = itemCreatedOffline({ synced: true })
    expect(synced.realIdAfterSync).toBe(true)
    expect(synced.shareable).toBe(true)
  })
})

describe('queueSize', () => {
  it('warns at eighty percent and refuses edits at the cap', () => {
    expect(queueSize({ entries: 0 }).shownInTheBanner).toBe(false)
    expect(queueSize({ entries: 1 }).shownInTheBanner).toBe(true)
    expect(queueSize({ entries: 399 }).warns).toBe(false)
    expect(queueSize({ entries: 400 }).warns).toBe(true)
    expect(queueSize({ entries: OFFLINE_QUEUE_CAP }).refusesNewEdits).toBe(true)
    expect(queueSize({ entries: OFFLINE_QUEUE_CAP - 1 }).refusesNewEdits).toBe(false)
    expect(queueSize({ entries: 3 }).discardingNeedsAConfirmation).toBe(true)
  })
})

describe('drain', () => {
  it('stops on a failed entry and reports counts', () => {
    const stopped = drain({ failedEntry: true })
    expect(stopped.aFailedEntryStopsTheDrain).toBe(true)
    expect(stopped.appliesInTimeOrder).toBe(true)
    expect(stopped.newEditsWaitForTheNextPass).toBe(true)
    expect(stopped.reportsAppliedConflictedAndRemaining).toBe(true)
    expect(stopped.resumesFromTheFirstUnapplied).toBe(true)
    expect(stopped.atomicAcrossEntries).toBe(false)
    expect(drain({ failedEntry: false }).aFailedEntryStopsTheDrain).toBe(false)
  })
})

describe('shareOffline', () => {
  it('offers no share offline and names the network', () => {
    const share = shareOffline()
    expect(share.offered).toBe(false)
    expect(share.storesAQueuedShare).toBe(false)
    expect(share.readingAndEditingStillWork).toBe(true)
    expect(share.namesTheNetworkAsTheReason).toBe(true)
  })
})

describe('lockOffline', () => {
  it('applies the idle lock offline and defers a remote removal', () => {
    const idle = lockOffline({ kind: 'idle' })
    expect(idle.worksOffline).toBe(true)
    expect(idle.appliesAtTheNextSync).toBe(false)
    const remote = lockOffline({ kind: 'remote-removal' })
    expect(remote.worksOffline).toBe(false)
    expect(remote.appliesAtTheNextSync).toBe(true)
    expect(remote.theBannerSaysItWasNotChecked).toBe(true)
  })
})
