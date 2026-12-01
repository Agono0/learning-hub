import { describe, expect, it } from 'vitest'
import {
  BACKUP_LIMITS,
  BACKUP_NEVER_LIST,
  backupExclusion,
  backupLimits,
  handOverPhone,
  lostPhone,
  movePlatform,
  neverInABackup,
  newPhone,
  oldPhone,
  removedDeviceReturns,
  restoredStore,
} from '../src/private-vault'

describe('backup limits', () => {
  it('states the six things a backup and a new phone cannot promise', () => {
    expect(backupLimits()).toEqual(BACKUP_LIMITS)
    expect(BACKUP_LIMITS.length).toBe(6)
    expect(BACKUP_LIMITS).toContain('aNewPhoneCannotReadTheOldPhonesLocalCopy')
  })

  it('returns the same list on every call', () => {
    expect(backupLimits()).toBe(BACKUP_LIMITS)
  })
})

describe('backupExclusion', () => {
  it('excludes the store and the wrapped key by default', () => {
    const excluded = backupExclusion({ optedIn: false })
    expect(excluded.excludedByDefault).toBe(true)
    expect(excluded.usesThePlatformMechanism).toBe(true)
    expect(excluded.includedOnlyWhenOptedIn).toBe(false)
    expect(excluded.statedInSettings).toBe(true)
  })

  it('allows an opt in and says the wrapped key still needs the key store', () => {
    const included = backupExclusion({ optedIn: true })
    expect(included.includedOnlyWhenOptedIn).toBe(true)
    expect(included.wrappedKeyStillNeedsTheKeyStore).toBe(true)
    expect(included.appliesToTheNextBackupOnly).toBe(true)
  })

  it('never includes the queue or the cache on any setting', () => {
    const included = backupExclusion({ optedIn: true })
    expect(included.writeQueueEverIncluded).toBe(false)
    expect(included.decryptedCacheEverIncluded).toBe(false)
  })
})

describe('restoredStore', () => {
  it('opens when the key entry is there and verifies', () => {
    const restored = restoredStore({ keyEntryPresent: true, keyVerifies: true })
    expect(restored.opens).toBe(true)
    expect(restored.showsTheUnusableState).toBe(false)
  })

  it('shows the unusable state when the key did not come back', () => {
    const restored = restoredStore({ keyEntryPresent: false, keyVerifies: false })
    expect(restored.opens).toBe(false)
    expect(restored.showsTheUnusableState).toBe(true)
    expect(restored.offersSignInAndFetch).toBe(true)
    expect(restored.offersRemoveTheLocalData).toBe(true)
    expect(restored.showsTitlesFromTheRestoredStore).toBe(false)
  })

  it('treats a key that reads but does not verify as unusable', () => {
    const restored = restoredStore({ keyEntryPresent: true, keyVerifies: false })
    expect(restored.opens).toBe(false)
    expect(restored.verifiesAgainstACheckValue).toBe(true)
    expect(restored.shownOncePerStart).toBe(true)
  })
})

describe('neverInABackup', () => {
  it('names the six items and enforces them by directory attribute', () => {
    const rule = neverInABackup()
    expect(rule.never).toEqual(BACKUP_NEVER_LIST)
    expect(rule.never.length).toBe(6)
    expect(rule.enforcedByDirectoryAttribute).toBe(true)
    expect(rule.oneConstantUsedByEveryWriter).toBe(true)
  })

  it('cleans a crash leftover before unlock, even when the vault cannot unlock', () => {
    const rule = neverInABackup()
    expect(rule.tempExportDeletedInFinally).toBe(true)
    expect(rule.crashLeftoversCleanedBeforeUnlock).toBe(true)
    expect(rule.cleanupRunsEvenWhenLocked).toBe(true)
  })
})

describe('newPhone', () => {
  it('enrols as a new device with its own key and no transfer from the old one', () => {
    const phone = newPhone({ otherDeviceEnrolled: true, vaultLarge: false })
    expect(phone.runsTheCeremony).toBe(true)
    expect(phone.ownDeviceKey).toBe(true)
    expect(phone.ownWrappedVaultKey).toBe(true)
    expect(phone.fetchesFromTheService).toBe(true)
    expect(phone.deviceToDeviceTransfer).toBe(false)
  })

  it('says the old device is still enrolled and notices it', () => {
    const phone = newPhone({ otherDeviceEnrolled: true, vaultLarge: false })
    expect(phone.statesTheOldDeviceIsStillEnrolled).toBe(true)
    expect(phone.oldDeviceGetsASecurityNotice).toBe(true)
  })

  it('warns about losing the vault when there is no other device and no recovery route', () => {
    const alone = newPhone({ otherDeviceEnrolled: false, vaultLarge: false })
    expect(alone.warnsWhenNoRecoveryRoute).toBe(true)
    expect(alone.statesTheOldDeviceIsStillEnrolled).toBe(false)
  })

  it('checks the storage before a large resync', () => {
    expect(newPhone({ otherDeviceEnrolled: true, vaultLarge: true }).storageCheckBeforeResync).toBe(
      true,
    )
    expect(
      newPhone({ otherDeviceEnrolled: true, vaultLarge: false }).storageCheckBeforeResync,
    ).toBe(false)
  })
})

describe('movePlatform', () => {
  it('moves by enrol, resync, remove, and never by a local file', () => {
    const move = movePlatform()
    expect(move.route).toEqual(['enrolNewDevice', 'resync', 'removeOldDevice'])
    expect(move.localExportImportIsTheRoute).toBe(false)
    expect(move.standardEncryptedExportAvailable).toBe(true)
    expect(move.oldStoreDeletedOnRemoval).toBe(true)
  })

  it('carries no remembered unlock and advises a recovery route first', () => {
    const move = movePlatform()
    expect(move.rememberedUnlockTransfers).toBe(false)
    expect(move.guideNamesFourSteps).toBe(true)
    expect(move.advisesARecoveryRouteFirst).toBe(true)
  })
})

describe('oldPhone', () => {
  it('works until it is removed and is never removed automatically', () => {
    const kept = oldPhone({ removed: false, offline: false })
    expect(kept.staysFunctionalUntilRemoved).toBe(true)
    expect(kept.autoRemoved).toBe(false)
    expect(kept.removalOfferedInTheNoticeAndTheList).toBe(true)
  })

  it('deletes at its next check once removed and shows in the list at once', () => {
    const removed = oldPhone({ removed: true, offline: true })
    expect(removed.staysFunctionalUntilRemoved).toBe(false)
    expect(removed.deletesAtItsNextCheck).toBe(true)
    expect(removed.removalShownImmediatelyInTheList).toBe(true)
    expect(removed.removableWhileOffline).toBe(true)
    expect(removed.inactiveAfterDays).toBe(30)
  })
})

describe('lostPhone', () => {
  it('removes, rotates and admits what stays readable', () => {
    const lost = lostPhone()
    expect(lost.removalTakesEffectAtItsNextCheck).toBe(true)
    expect(lost.removalRotatesTheVaultKey).toBe(true)
    expect(lost.contentAlreadyUnlockedStaysReadable).toBe(true)
    expect(lost.offersSignOutEverywhere).toBe(true)
  })

  it('never claims a remote wipe and audits both actions', () => {
    const lost = lostPhone()
    expect(lost.claimsRemoteWipe).toBe(false)
    expect(lost.bothActionsAudited).toBe(true)
    expect(lost.deviceListReachableFromAnywhere).toBe(true)
  })
})

describe('handOverPhone', () => {
  it('removes, confirms, then resets, in that order', () => {
    const hand = handOverPhone()
    expect(hand.checklist).toEqual(['removeTheDevice', 'confirmInTheDeviceList', 'resetThePhone'])
    expect(hand.orderMatters).toBe(true)
    expect(hand.onePageWithThreeStepsAndTwoCaveats).toBe(true)
  })

  it('names both caveats and the route for a phone already reset', () => {
    const hand = handOverPhone()
    expect(hand.mentionsAPlatformBackupMayHoldTheStore).toBe(true)
    expect(hand.mentionsAKeyStoreBackupIsOutsideControl).toBe(true)
    expect(hand.removalFromAnotherDeviceCoversAResetPhone).toBe(true)
    expect(hand.listShowsRemovedWithItsDate).toBe(true)
  })
})

describe('removedDeviceReturns', () => {
  it('stops before sending and offers an export', () => {
    const back = removedDeviceReturns({ choseExport: true })
    expect(back.stopsSyncBeforeSending).toBe(true)
    expect(back.showsOneScreenWithWhoAndWhen).toBe(true)
    expect(back.offersAStandardEncryptedExport).toBe(true)
  })

  it('deletes the store, keys and queue and never replays the queue', () => {
    const back = removedDeviceReturns({ choseExport: false })
    expect(back.deletesStoreKeysAndQueue).toBe(true)
    expect(back.replaysTheQueue).toBe(false)
    expect(back.cannotBeDismissedWithoutAChoice).toBe(true)
    expect(back.sameScreenOnEveryPlatform).toBe(true)
  })
})
