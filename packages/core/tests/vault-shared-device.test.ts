import { describe, expect, it } from 'vitest'
import {
  HIDDEN_TAB_SECONDS,
  SECRET_MASK_SECONDS,
  SHARED_DEVICE_LIMITS,
  SHARED_IDLE_MINUTES,
  browserSession,
  focusLost,
  idleLock,
  lostSharedDevice,
  recoveryOnASharedDevice,
  secondAccountUnlocks,
  sharedDeviceLimits,
  sharedSetting,
  whatStaysOnTheDevice,
  whatTheSettingTurnsOff,
} from '../src/private-vault'

describe('shared device limits', () => {
  it('states the six things the setting cannot promise', () => {
    expect(sharedDeviceLimits()).toEqual(SHARED_DEVICE_LIMITS)
    expect(SHARED_DEVICE_LIMITS.length).toBe(6)
    expect(SHARED_IDLE_MINUTES).toBe(5)
  })
})

describe('sharedSetting', () => {
  it('shortens the lifetime and refuses remember this device', () => {
    const on = sharedSetting({ turnedOn: true })
    expect(on.idleMinutes).toBe(SHARED_IDLE_MINUTES)
    expect(on.rememberThisDeviceAllowed).toBe(false)
    expect(on.storedOnTheDevice).toBe(true)
    expect(on.locksOnceWhenTurnedOn).toBe(true)
    expect(on.detectedByTheProduct).toBe(false)
  })

  it('leaves a personal device as it was', () => {
    const off = sharedSetting({ turnedOn: false })
    expect(off.idleMinutes).toBe(0)
    expect(off.rememberThisDeviceAllowed).toBe(true)
  })
})

describe('whatTheSettingTurnsOff', () => {
  it('refuses copy and quick view and keeps reading', () => {
    const on = whatTheSettingTurnsOff({ turnedOn: true })
    expect(on.copyRefused).toBe(true)
    expect(on.quickViewOff).toBe(true)
    expect(on.readsAndOpensStillWork).toBe(true)
    expect(on.changesWhatSyncs).toBe(false)
    expect(on.marksPasswordFields).toBe(true)
    expect(on.thePlatformManagerMayIgnoreTheMarker).toBe(true)
  })

  it('changes nothing when the setting is off', () => {
    const off = whatTheSettingTurnsOff({ turnedOn: false })
    expect(off.copyRefused).toBe(false)
    expect(off.quickViewOff).toBe(false)
  })
})

describe('idleLock', () => {
  it('locks on a hidden tab after thirty seconds and never signs out', () => {
    expect(idleLock({ hiddenSeconds: 29 }).locksOnAHiddenTab).toBe(false)
    expect(idleLock({ hiddenSeconds: HIDDEN_TAB_SECONDS }).locksOnAHiddenTab).toBe(true)
    const lock = idleLock({ hiddenSeconds: 40 })
    expect(lock.idleMinutes).toBe(SHARED_IDLE_MINUTES)
    expect(lock.clearsDecryptedSecrets).toBe(true)
    expect(lock.signsThePersonOut).toBe(false)
  })
})

describe('secondAccountUnlocks', () => {
  it('locks the first account when a second unlocks', () => {
    expect(secondAccountUnlocks({ accountsUnlocked: 1 }).locksTheFirst).toBe(false)
    const second = secondAccountUnlocks({ accountsUnlocked: 2 })
    expect(second.locksTheFirst).toBe(true)
    expect(second.unlockedAtOnce).toBe(1)
    expect(second.keysInSeparateStorage).toBe(true)
    expect(second.cacheIsPerAccount).toBe(true)
    expect(second.signingOutOneLeavesTheOther).toBe(true)
  })
})

describe('browserSession', () => {
  it('keeps the session in memory and never the key in storage', () => {
    const session = browserSession({ accountHintOn: true })
    expect(session.sessionTokenInMemoryOnly).toBe(true)
    expect(session.vaultKeyInBrowserStorage).toBe(false)
    expect(session.keepsTheAccountName).toBe(true)
    expect(session.reloadAsksForTheKey).toBe(true)
    expect(browserSession({ accountHintOn: false }).keepsTheAccountName).toBe(false)
  })
})

describe('whatStaysOnTheDevice', () => {
  it('lists four things and clears them without deleting vault data', () => {
    const stays = whatStaysOnTheDevice()
    expect(stays.list.length).toBe(4)
    expect(stays.list).toContain('deviceSetting')
    expect(stays.clearsAllFour).toBe(true)
    expect(stays.deletesTheAccountsDataInTheVault).toBe(false)
    expect(stays.asksForTheKeyFirst).toBe(true)
    expect(stays.reachesTheBrowsersCache).toBe(false)
  })
})

describe('lostSharedDevice', () => {
  it('refuses writes without erasing the disk copy', () => {
    const lost = lostSharedDevice({ shared: true })
    expect(lost.showsLastSeenAndSharedFlag).toBe(true)
    expect(lost.stopsSync).toBe(true)
    expect(lost.refusesWritesAtTheNextCheck).toBe(true)
    expect(lost.erasesTheEncryptedCopyOnTheDisk).toBe(false)
    expect(lost.theDiskCopyStillOpensWithTheKey).toBe(true)
    expect(lost.recordedInTheAuditLog).toBe(true)
  })
})

describe('recoveryOnASharedDevice', () => {
  it('warns once without blocking and never writes the key to storage', () => {
    const recovery = recoveryOnASharedDevice({ sharedSettingKnown: false })
    expect(recovery.warnsOnce).toBe(true)
    expect(recovery.namesPrintingAndRemoval).toBe(true)
    expect(recovery.blocks).toBe(false)
    expect(recovery.turnsTheSettingOnByDefault).toBe(true)
    expect(recovery.writesTheKeyToBrowserStorage).toBe(false)
    expect(recoveryOnASharedDevice({ sharedSettingKnown: true }).turnsTheSettingOnByDefault).toBe(
      false,
    )
  })
})

describe('focusLost', () => {
  it('masks a revealed secret without locking or detecting screen sharing', () => {
    const masked = focusLost({ sharedSettingOn: true })
    expect(masked.masksWithinSeconds).toBe(SECRET_MASK_SECONDS)
    expect(masked.masksARevealedSecret).toBe(true)
    expect(masked.locksTheVault).toBe(false)
    expect(masked.detectsScreenSharing).toBe(false)
    expect(focusLost({ sharedSettingOn: false }).masksARevealedSecret).toBe(false)
  })
})
