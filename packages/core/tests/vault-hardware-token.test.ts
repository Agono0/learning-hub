import { describe, expect, it } from 'vitest'
import {
  TOKEN_LIMITS,
  TOKEN_WRAPS_PER_DEVICE,
  backupToken,
  lostToken,
  tokenAcrossDevices,
  tokenInterfaceMissing,
  tokenLimits,
  tokenOperation,
  tokenPin,
  tokenSharedByTwoAccounts,
  tokenUsedByAScript,
  wrappedToTheToken,
} from '../src/private-vault'

describe('hardware token limits', () => {
  it('states the six things a token cannot promise', () => {
    expect(tokenLimits()).toEqual(TOKEN_LIMITS)
    expect(TOKEN_LIMITS.length).toBe(6)
    expect(TOKEN_WRAPS_PER_DEVICE).toBe(2)
  })
})

describe('wrappedToTheToken', () => {
  it('keeps the private key in the token and caps the wraps per device', () => {
    const one = wrappedToTheToken({ tokens: 1 })
    expect(one.privateKeyExportable).toBe(false)
    expect(one.unlockNeedsTheToken).toBe(true)
    expect(one.keyExistsOnlyInMemory).toBe(true)
    expect(one.wrapsHeld).toBe(1)
    expect(one.destroyedTokenTakesItsWrap).toBe(true)
    expect(wrappedToTheToken({ tokens: 3 }).wrapsHeld).toBe(TOKEN_WRAPS_PER_DEVICE)
  })
})

describe('tokenOperation', () => {
  it('asks for one unwrap behind a gesture and stores no PIN', () => {
    const op = tokenOperation({ gestureGiven: true })
    expect(op.operations).toEqual(['unwrap'])
    expect(op.otherRequestsRefused).toBe(true)
    expect(op.needsAGesture).toBe(true)
    expect(op.unwraps).toBe(true)
    expect(op.storesThePin).toBe(false)
  })

  it('does not unwrap without the gesture', () => {
    expect(tokenOperation({ gestureGiven: false }).unwraps).toBe(false)
  })
})

describe('tokenAcrossDevices', () => {
  it('leaves the other devices able to unlock after one removal', () => {
    const after = tokenAcrossDevices({ devices: 2, oneRemoved: true })
    expect(after.oneWrapPerDevice).toBe(true)
    expect(after.samePublicKeyForAll).toBe(true)
    expect(after.otherDevicesStillUnlock).toBe(true)
    expect(after.showsTheDeviceCount).toBe(true)
    expect(after.aDeviceCanUnwrapAnotherDevicesWrap).toBe(false)
  })

  it('cannot help when the only device is removed', () => {
    expect(tokenAcrossDevices({ devices: 1, oneRemoved: true }).otherDevicesStillUnlock).toBe(false)
  })
})

describe('tokenPin', () => {
  it('keeps a wrong PIN out of the vault failure count', () => {
    const wrong = tokenPin({ pinCorrect: false })
    expect(wrong.countsTowardTheVaultsFailureCount).toBe(false)
    expect(wrong.showsTheTokenRefused).toBe(true)
    expect(wrong.tokenLockIsTheLimit).toBe(true)
    expect(wrong.offersTheRecoveryPath).toBe(true)
    expect(tokenPin({ pinCorrect: true }).showsTheTokenRefused).toBe(false)
  })
})

describe('tokenSharedByTwoAccounts', () => {
  it('refuses a second account on the same device and leaks no address', () => {
    const refused = tokenSharedByTwoAccounts({ sameDevice: true, alreadyEnrolled: true })
    expect(refused.refused).toBe(true)
    expect(refused.namesTheOtherWorkspace).toBe(true)
    expect(refused.namesTheOtherAddress).toBe(false)
    expect(refused.aGlobalTokenRegistryExists).toBe(false)
  })

  it('cannot detect another device', () => {
    const other = tokenSharedByTwoAccounts({ sameDevice: false, alreadyEnrolled: true })
    expect(other.refused).toBe(false)
    expect(other.detectedAcrossDevices).toBe(false)
  })
})

describe('lostToken', () => {
  it('deletes the wraps without changing the vault key', () => {
    const lost = lostToken({ otherTokens: 1 })
    expect(lost.deletesItsWraps).toBe(true)
    expect(lost.changesTheVaultKey).toBe(false)
    expect(lost.otherTokenStillUnlocks).toBe(true)
    expect(lost.tellsThePersonOnce).toBe(true)
    expect(lost.rotationOffered).toBe(false)
    expect(lostToken({ otherTokens: 0 }).otherTokenStillUnlocks).toBe(false)
  })
})

describe('backupToken', () => {
  it('unlocks with the backup when the primary is absent', () => {
    const backup = backupToken({ primaryPresent: false })
    expect(backup.offeredInTheSameFlow).toBe(true)
    expect(backup.independentWrap).toBe(true)
    expect(backup.rolesCanBeSwapped).toBe(true)
    expect(backup.unlocks).toBe(true)
    expect(backup.checksWhereTheyAreKept).toBe(false)
  })

  it('prefers the primary when it is present', () => {
    expect(backupToken({ primaryPresent: true }).unlocks).toBe(false)
  })
})

describe('tokenInterfaceMissing', () => {
  it('shows no prompt without the platform interface and falls back', () => {
    const missing = tokenInterfaceMissing({ interfacePresent: false })
    expect(missing.offersATokenUnlock).toBe(false)
    expect(missing.opensAPrompt).toBe(false)
    expect(missing.checksAtUnlockTime).toBe(true)
    expect(missing.fallsBackToPassword).toBe(true)
    expect(missing.recordedLocally).toBe(true)
  })

  it('offers the token when the interface is there', () => {
    const present = tokenInterfaceMissing({ interfacePresent: true })
    expect(present.offersATokenUnlock).toBe(true)
    expect(present.fallsBackToPassword).toBe(false)
  })
})

describe('tokenUsedByAScript', () => {
  it('never offers a gesture free mode', () => {
    const script = tokenUsedByAScript()
    expect(script.worksUnattended).toBe(false)
    expect(script.offersAGestureFreeMode).toBe(false)
    expect(script.pointsAtTheServiceIdentity).toBe(true)
    expect(script.aGestureIsThePoint).toBe(true)
  })
})
