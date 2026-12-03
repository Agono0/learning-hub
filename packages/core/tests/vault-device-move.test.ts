import { describe, expect, it } from 'vitest'
import {
  DEVICE_MOVE_LIMITS,
  PAIRING_FAIL_SECONDS,
  PAIRING_MINUTES,
  anotherAccountOnTheDevice,
  deviceMoveLimits,
  noOldDevice,
  pairing,
  pairingCancel,
  pairingFailure,
  pairingMessage,
  pairingOnSharedDevice,
  twoVaults,
  wipeDuringPairing,
} from '../src/vault'

describe('device move limits', () => {
  it('states the six things a move cannot promise', () => {
    expect(deviceMoveLimits()).toEqual(DEVICE_MOVE_LIMITS)
    expect(DEVICE_MOVE_LIMITS.length).toBe(6)
    expect(PAIRING_MINUTES).toBe(5)
    expect(PAIRING_FAIL_SECONDS).toBe(30)
  })
})

describe('pairing', () => {
  it('uses a code and a phrase and never holds the key in plain', () => {
    const paired = pairing({ phrasesMatch: true })
    expect(paired.codeAndPhrase).toBe(true)
    expect(paired.keyEncryptedUnderTheCode).toBe(true)
    expect(paired.theServerHoldsTheKeyInPlain).toBe(false)
    expect(paired.phrasesMatch).toBe(true)
    expect(paired.expiresInMinutes).toBe(PAIRING_MINUTES)
    expect(paired.worksOnce).toBe(true)
    expect(paired.recordedOnTheOldDevice).toBe(true)
  })

  it('stops on a phrase mismatch', () => {
    expect(pairing({ phrasesMatch: false }).phrasesMatch).toBe(false)
    expect(pairing({ phrasesMatch: false }).recordedOnTheOldDevice).toBe(false)
  })
})

describe('pairingMessage', () => {
  it('carries exactly three fields and no account token', () => {
    const message = pairingMessage()
    expect(message.fields).toEqual(['vaultKey', 'vaultId', 'payloadLocation'])
    expect(message.fields.length).toBe(3)
    expect(message.sendsTheAccountToken).toBe(false)
    expect(message.storesTheMessageAfterwards).toBe(false)
    expect(message.showsOneLineOfScope).toBe(true)
    expect(message.isARealGrant).toBe(true)
  })
})

describe('pairingCancel', () => {
  it('leaves no key on the new device', () => {
    const cancelled = pairingCancel({ timedOut: false })
    expect(cancelled.cancelOnBothDevices).toBe(true)
    expect(cancelled.clearsTheNewDevice).toBe(true)
    expect(cancelled.keyLeftOnTheNewDevice).toBe(false)
    expect(cancelled.theCodeStopsWorking).toBe(true)
    expect(cancelled.aNewPairingWorksAtOnce).toBe(true)
    expect(cancelled.behavesAsACancel).toBe(false)
  })

  it('treats a timeout as a cancel', () => {
    expect(pairingCancel({ timedOut: true }).behavesAsACancel).toBe(true)
  })
})

describe('anotherAccountOnTheDevice', () => {
  it('adds a slot and keeps the other account readable', () => {
    const added = anotherAccountOnTheDevice({ accountsBefore: 1 })
    expect(added.accountsAfter).toBe(2)
    expect(added.replacesTheExistingSlot).toBe(false)
    expect(added.storesTheKeysApart).toBe(true)
    expect(added.theOtherAccountsItemsStayReadable).toBe(true)
    expect(added.signsTheOtherAccountOut).toBe(false)
  })
})

describe('pairingOnSharedDevice', () => {
  it('inherits the device setting and needs the key to turn it off', () => {
    const inherited = pairingOnSharedDevice({ deviceSettingAlreadyOn: true })
    expect(inherited.offersTheSetting).toBe(true)
    expect(inherited.inheritsTheDeviceSetting).toBe(true)
    expect(inherited.turningItOffNeedsTheKey).toBe(true)
    expect(inherited.theClearActionCoversBothAccounts).toBe(true)
    expect(inherited.saysTheVaultIsTemporary).toBe(true)
    expect(pairingOnSharedDevice({ deviceSettingAlreadyOn: false }).inheritsTheDeviceSetting).toBe(
      false,
    )
  })
})

describe('noOldDevice', () => {
  it('offers the two key paths and no support unlock', () => {
    const both = noOldDevice({ hasRecoveryKey: true, hasPrintedSheet: true })
    expect(both.paths).toEqual(['recovery-key', 'printed-sheet'])
    expect(both.supportUnlockOffered).toBe(false)
    expect(both.recordsTheSetupPath).toBe(true)
    expect(both.saysThereIsNoPath).toBe(false)
  })

  it('says there is no path when a person has neither', () => {
    const neither = noOldDevice({ hasRecoveryKey: false, hasPrintedSheet: false })
    expect(neither.paths).toEqual([])
    expect(neither.recordsTheSetupPath).toBe(false)
    expect(neither.saysThereIsNoPath).toBe(true)
  })
})

describe('pairingFailure', () => {
  it('names three causes and never falls back to the server', () => {
    const failure = pairingFailure()
    expect(failure.connectingState).toBe(true)
    expect(failure.failsAfterSeconds).toBe(PAIRING_FAIL_SECONDS)
    expect(failure.causes.length).toBe(3)
    expect(failure.offersTheRecoveryPath).toBe(true)
    expect(failure.retriesWithANewCodeInOneAction).toBe(true)
    expect(failure.fallsBackToTheServer).toBe(false)
    expect(failure.recordedAsAFailedPairing).toBe(true)
  })
})

describe('twoVaults', () => {
  it('carries one vault per pairing and needs a second code', () => {
    const first = twoVaults({ vaultsPaired: 0 })
    expect(first.vaultsCarriedPerPairing).toBe(1)
    expect(first.needsASecondCode).toBe(false)
    expect(first.vaultsOnTheNewDevice).toBe(0)
    const second = twoVaults({ vaultsPaired: 2 })
    expect(second.needsASecondCode).toBe(true)
    expect(second.recordNamesTheVault).toBe(true)
    expect(second.theOldDeviceStaysUsable).toBe(true)
    expect(second.vaultsOnTheNewDevice).toBe(2)
  })
})

describe('wipeDuringPairing', () => {
  it('cancels an open pairing and keeps a completed one', () => {
    const open = wipeDuringPairing({ pairingCompleted: false })
    expect(open.cancelsAnOpenPairing).toBe(true)
    expect(open.theNewDeviceIsEmpty).toBe(true)
    expect(open.listedAfterCompletion).toBe(false)
    const done = wipeDuringPairing({ pairingCompleted: true })
    expect(done.aCompletedPairingStands).toBe(true)
    expect(done.listedAfterCompletion).toBe(true)
  })
})
