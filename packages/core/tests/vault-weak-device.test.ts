import { describe, expect, it } from 'vitest'
import {
  PIN_ONLY_ITERATIONS,
  PIN_ONLY_MIN_LENGTH,
  UNLOCK_TARGET_MS,
  WEAK_DEVICE_LIMITS,
  WEAK_DEVICE_POLICY_WARNING_DAYS,
  borrowedDevice,
  deviceRecord,
  keyStoreCapability,
  moveToBetterDevice,
  pinOnlyWrap,
  unattestedStore,
  weakDeviceLimits,
  weakDevicePolicy,
  weakDeviceUnlockTime,
  weakDeviceWarning,
} from '../src/private-vault'

describe('weak device limits', () => {
  it('states the six things a device without a key store cannot promise', () => {
    expect(weakDeviceLimits()).toEqual(WEAK_DEVICE_LIMITS)
    expect(WEAK_DEVICE_LIMITS.length).toBe(6)
    expect(WEAK_DEVICE_LIMITS).toContain('cannotMakeAShortPinSafe')
  })

  it('returns the same list on every call', () => {
    expect(weakDeviceLimits()).toBe(WEAK_DEVICE_LIMITS)
  })
})

describe('keyStoreCapability', () => {
  it('reports present, present but weak, or absent', () => {
    expect(
      keyStoreCapability({ platformReportsAStore: true, storeCanBeAttested: true }).capability,
    ).toBe('present')
    expect(
      keyStoreCapability({ platformReportsAStore: true, storeCanBeAttested: false }).capability,
    ).toBe('presentButWeak')
    expect(
      keyStoreCapability({ platformReportsAStore: false, storeCanBeAttested: false }).capability,
    ).toBe('absent')
  })

  it('is one check whose result everything else reads', () => {
    const check = keyStoreCapability({ platformReportsAStore: true, storeCanBeAttested: true })
    expect(check.oneCheckFunction).toBe(true)
    expect(check.storedPerDevice).toBe(true)
    expect(check.recheckedAfterAPlatformUpgrade).toBe(true)
    expect(check.everyOtherPartReadsTheResult).toBe(true)
  })
})

describe('pinOnlyWrap', () => {
  it('uses six hundred thousand iterations and a longer minimum pin', () => {
    const wrap = pinOnlyWrap({ capability: 'absent' })
    expect(PIN_ONLY_ITERATIONS).toBe(600000)
    expect(wrap.iterations).toBe(600000)
    expect(PIN_ONLY_MIN_LENGTH).toBe(8)
    expect(wrap.minimumPinLength).toBe(8)
  })

  it('records the route and rewraps only on a device that gains a store', () => {
    expect(pinOnlyWrap({ capability: 'absent' }).routeRecorded).toBe('pinOnly')
    expect(pinOnlyWrap({ capability: 'present' }).routeRecorded).toBe('keyStore')
    expect(pinOnlyWrap({ capability: 'absent' }).rewrapsOnALaterDevice).toBe(true)
    expect(pinOnlyWrap({ capability: 'present' }).rewrapsOnALaterDevice).toBe(false)
    expect(pinOnlyWrap({ capability: 'absent' }).pinLeavesTheDevice).toBe(false)
  })
})

describe('weakDeviceWarning', () => {
  it('names the device and gates continue on the warning being shown', () => {
    const before = weakDeviceWarning({
      capability: 'absent',
      warningShown: false,
      borrowedDevice: false,
    })
    expect(before.warningShown).toBe(false)
    expect(before.continueAvailable).toBe(false)
    expect(before.namesTheDeviceInOneSentence).toBe(true)
    const after = weakDeviceWarning({
      capability: 'absent',
      warningShown: true,
      borrowedDevice: false,
    })
    expect(after.continueAvailable).toBe(true)
    expect(after.recordedWithTheTime).toBe(true)
  })

  it('skips the warning on a strong device and adds the borrowed device line', () => {
    expect(
      weakDeviceWarning({ capability: 'present', warningShown: false, borrowedDevice: false })
        .continueAvailable,
    ).toBe(true)
    expect(
      weakDeviceWarning({ capability: 'absent', warningShown: true, borrowedDevice: true })
        .extraBorrowedDeviceLine,
    ).toBe(true)
  })
})

describe('weakDevicePolicy', () => {
  it('blocks unlocking under a requirement without blocking reading', () => {
    const blocked = weakDevicePolicy({
      policyRequiresAKeyStore: true,
      capability: 'presentButWeak',
      enrolledBeforeThePolicy: false,
    })
    expect(blocked.mayUnlock).toBe(false)
    expect(blocked.mayReadNonVaultContent).toBe(true)
    expect(blocked.refusalNamesThePolicyClass).toBe(true)
    expect(blocked.offersTheDeviceList).toBe(true)
  })

  it('warns an existing device for thirty days instead of locking it out at once', () => {
    const existing = weakDevicePolicy({
      policyRequiresAKeyStore: true,
      capability: 'absent',
      enrolledBeforeThePolicy: true,
    })
    expect(WEAK_DEVICE_POLICY_WARNING_DAYS).toBe(30)
    expect(existing.warningDays).toBe(30)
    expect(existing.locksAnExistingDeviceOutImmediately).toBe(false)
  })

  it('lets a strong device unlock under the requirement', () => {
    expect(
      weakDevicePolicy({
        policyRequiresAKeyStore: true,
        capability: 'present',
        enrolledBeforeThePolicy: false,
      }).mayUnlock,
    ).toBe(true)
    expect(
      weakDevicePolicy({
        policyRequiresAKeyStore: false,
        capability: 'absent',
        enrolledBeforeThePolicy: false,
      }).warningDays,
    ).toBe(0)
  })
})

describe('unattestedStore', () => {
  it('treats an unattestable store as weak and shows no hardware claim', () => {
    const unattested = unattestedStore({ platformReturnsAVerifiableAttestation: false })
    expect(unattested.capability).toBe('presentButWeak')
    expect(unattested.showsAHardwareBackedClaim).toBe(false)
    expect(unattested.usesTheStoreAnyway).toBe(true)
    expect(unattested.recordStatesStoreWithoutAttestation).toBe(true)
  })

  it('lists the three device states', () => {
    expect(
      unattestedStore({ platformReturnsAVerifiableAttestation: true }).deviceListStates,
    ).toEqual(['hardware', 'storeWithoutAttestation', 'none'])
  })
})

describe('borrowedDevice', () => {
  it('writes no wrapped key in session only mode', () => {
    const session = borrowedDevice({ sessionOnlyMode: true })
    expect(session.writesAWrappedKeyToTheDevice).toBe(false)
    expect(session.survivesARestart).toBe(false)
    expect(session.asksForThePinAfterEveryRestart).toBe(true)
    expect(borrowedDevice({ sessionOnlyMode: false }).writesAWrappedKeyToTheDevice).toBe(true)
  })

  it('leaves the kiosk rules alone and keeps the choice per device', () => {
    const session = borrowedDevice({ sessionOnlyMode: true })
    expect(session.kioskRulesUnchanged).toBe(true)
    expect(session.choiceIsPerDeviceAndNotSynced).toBe(true)
    expect(session.showsTheExtraLine).toBe(true)
  })
})

describe('weakDeviceUnlockTime', () => {
  it('shows a progress line past three seconds and never lowers the cost', () => {
    expect(UNLOCK_TARGET_MS).toBe(3000)
    expect(weakDeviceUnlockTime({ measuredMs: 4200 }).showsAProgressLine).toBe(true)
    expect(weakDeviceUnlockTime({ measuredMs: 900 }).showsAProgressLine).toBe(false)
    expect(weakDeviceUnlockTime({ measuredMs: 4200 }).lowersTheIterationCount).toBe(false)
    expect(weakDeviceUnlockTime({ measuredMs: 4200 }).iterationCountIsAConstant).toBe(true)
  })

  it('lists a device that misses by double as slow rather than blocked', () => {
    expect(weakDeviceUnlockTime({ measuredMs: 7000 }).listedAsSlowNotBlocked).toBe(true)
    expect(weakDeviceUnlockTime({ measuredMs: 4000 }).listedAsSlowNotBlocked).toBe(false)
    expect(weakDeviceUnlockTime({ measuredMs: 7000 }).missesTheTarget).toBe(true)
  })
})

describe('moveToBetterDevice', () => {
  it('is an enrolment and leaves the epoch unchanged', () => {
    const move = moveToBetterDevice({ oldDeviceRemoved: false })
    expect(move.isARotation).toBe(false)
    expect(move.epochUnchanged).toBe(true)
    expect(move.oldDeviceKeepsAccessUntilRemoved).toBe(true)
    expect(move.tellsThePersonTheOldDeviceStillHoldsTheKey).toBe(true)
  })

  it('deletes the old wrap when the old device is removed', () => {
    const removed = moveToBetterDevice({ oldDeviceRemoved: true })
    expect(removed.oldWrapDeletedOnRemoval).toBe(true)
    expect(removed.removalRecorded).toBe(true)
    expect(removed.oldDeviceKeepsAccessUntilRemoved).toBe(false)
  })
})

describe('deviceRecord', () => {
  it('holds capability, route and a coarse unlock time and no key material', () => {
    const record = deviceRecord({ lastUnlockHour: 14 })
    expect(record.fields).toEqual([
      'deviceName',
      'platform',
      'capabilityState',
      'wrapRoute',
      'lastUnlockHour',
      'sessionOnly',
    ])
    expect(record.holdsKeyMaterial).toBe(false)
    expect(record.holdsAFingerprint).toBe(false)
    expect(record.holdsAPinDerivedValue).toBe(false)
    expect(record.lastUnlockStoredToTheHour).toBe(true)
  })

  it('is readable by the person and an admin of a managed device and deleted with the device', () => {
    const record = deviceRecord({ lastUnlockHour: 3 })
    expect(record.readableByThePerson).toBe(true)
    expect(record.readableByAnAdminForAManagedDevice).toBe(true)
    expect(record.deletedWithTheDevice).toBe(true)
  })
})
