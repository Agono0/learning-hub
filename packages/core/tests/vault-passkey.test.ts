import { describe, expect, it } from 'vitest'
import {
  PASSKEY_LIMITS,
  STALE_CREDENTIAL_DAYS,
  addPasskey,
  credentialOnAnotherDevice,
  dismissedPrompt,
  lostDeviceRemoval,
  passkeyAndSecondFactor,
  passkeyLimits,
  passkeyUnlock,
  unsupportedCredential,
  wrapMethod,
  wrongVault,
} from '../src/private-vault'

describe('passkey limits', () => {
  it('states the six things a passkey cannot promise', () => {
    expect(passkeyLimits()).toEqual(PASSKEY_LIMITS)
    expect(PASSKEY_LIMITS.length).toBe(6)
    expect(STALE_CREDENTIAL_DAYS).toBe(90)
  })
})

describe('passkeyUnlock', () => {
  it('needs no password and unwraps locally', () => {
    const unlock = passkeyUnlock({ credentialVaultId: 'v1', vaultId: 'v1' })
    expect(unlock.asksForAPassword).toBe(false)
    expect(unlock.unwrapsLocally).toBe(true)
    expect(unlock.serverSeesASignatureAndNotTheKey).toBe(true)
    expect(unlock.credentialMatchesTheVault).toBe(true)
    expect(unlock.storedWithTheCredentialId).toBe(true)
  })

  it('refuses a credential from another vault and keeps the session rules', () => {
    expect(
      passkeyUnlock({ credentialVaultId: 'v1', vaultId: 'v2' }).credentialMatchesTheVault,
    ).toBe(false)
    expect(passkeyUnlock({ credentialVaultId: 'v1', vaultId: 'v2' }).followsTheSessionRules).toBe(
      true,
    )
    expect(
      passkeyUnlock({ credentialVaultId: 'v1', vaultId: 'v1' }).losingTheAuthenticatorLosesThisPath,
    ).toBe(true)
  })
})

describe('wrapMethod', () => {
  it('keeps nothing on the server when a large blob exists', () => {
    const blob = wrapMethod({ largeBlobAvailable: true })
    expect(blob.method).toBe('large-blob')
    expect(blob.serverHoldsAWrappedCopy).toBe(false)
    expect(blob.derivationCostMatchesThePasswordPath).toBe(false)
    expect(blob.recordsTheMethod).toBe(true)
  })

  it('stores a wrapped copy and matches the password cost otherwise', () => {
    const derived = wrapMethod({ largeBlobAvailable: false })
    expect(derived.method).toBe('derived')
    expect(derived.serverHoldsAWrappedCopy).toBe(true)
    expect(derived.derivationCostMatchesThePasswordPath).toBe(true)
    expect(derived.methodChangeRewrapsAndRemovesTheOldCopy).toBe(true)
  })
})

describe('credentialOnAnotherDevice', () => {
  it('offers a synced credential anywhere and a bound one only where it was made', () => {
    expect(credentialOnAnotherDevice({ synced: true, sameDevice: false }).offeredHere).toBe(true)
    expect(credentialOnAnotherDevice({ synced: false, sameDevice: false }).offeredHere).toBe(false)
    expect(credentialOnAnotherDevice({ synced: false, sameDevice: false }).namesTheDevice).toBe(
      true,
    )
    expect(credentialOnAnotherDevice({ synced: false, sameDevice: true }).offeredHere).toBe(true)
  })

  it('relies on the platform claim and keeps the other routes', () => {
    const bound = credentialOnAnotherDevice({ synced: false, sameDevice: true })
    expect(bound.dependsOnThePlatformClaim).toBe(true)
    expect(bound.showsLastUseToTheHour).toBe(true)
    expect(bound.removingTheLastOneLeavesPasswordAndRecovery).toBe(true)
  })
})

describe('dismissedPrompt', () => {
  it('falls back to the password without counting a failure', () => {
    const dismissed = dismissedPrompt({ outcome: 'dismissed' })
    expect(dismissed.showsThePasswordField).toBe(true)
    expect(dismissed.increasesTheFailureCount).toBe(false)
    expect(dismissed.showsItsOwnLine).toBe(false)
    expect(dismissed.hidesThePasskeyButton).toBe(false)
    expect(dismissed.fallbackOrder).toEqual(['passkey', 'password', 'recovery-key'])
  })

  it('gives a platform error its own line and hides a button that cannot work', () => {
    expect(dismissedPrompt({ outcome: 'platform-error' }).showsItsOwnLine).toBe(true)
    const none = dismissedPrompt({ outcome: 'no-authenticator' })
    expect(none.hidesThePasskeyButton).toBe(true)
    expect(none.showsThePasswordField).toBe(false)
  })
})

describe('addPasskey', () => {
  it('refuses a locked vault and requires a fresh confirmation', () => {
    expect(
      addPasskey({ vaultUnlocked: false, freshConfirmation: true, workspaceRequiresPasskey: false })
        .allowed,
    ).toBe(false)
    expect(
      addPasskey({ vaultUnlocked: true, freshConfirmation: false, workspaceRequiresPasskey: false })
        .allowed,
    ).toBe(false)
    const ok = addPasskey({
      vaultUnlocked: true,
      freshConfirmation: true,
      workspaceRequiresPasskey: true,
    })
    expect(ok.allowed).toBe(true)
    expect(ok.reEncryptsItems).toBe(false)
    expect(ok.promptsAMemberWithoutOne).toBe(true)
  })

  it('removes with the same confirmation and records the device', () => {
    const added = addPasskey({
      vaultUnlocked: true,
      freshConfirmation: true,
      workspaceRequiresPasskey: false,
    })
    expect(added.removesWithTheSameConfirmation).toBe(true)
    expect(added.recordsTheDeviceAndTheTime).toBe(true)
    expect(added.promptsAMemberWithoutOne).toBe(false)
  })
})

describe('lostDeviceRemoval', () => {
  it('deletes the wrapped key and keeps the other routes', () => {
    const removed = lostDeviceRemoval({ lastUsedDaysAgo: 2 })
    expect(removed.deletesTheWrappedKey).toBe(true)
    expect(removed.refusesTheCredentialEvenIfTheAuthenticatorKeepsIt).toBe(true)
    expect(removed.changesTheVaultKey).toBe(false)
    expect(removed.keepsPasswordAndRecoveryRoutes).toBe(true)
  })

  it('marks a credential stale after ninety days', () => {
    expect(lostDeviceRemoval({ lastUsedDaysAgo: 89 }).marksTheCredentialStale).toBe(false)
    expect(lostDeviceRemoval({ lastUsedDaysAgo: 90 }).marksTheCredentialStale).toBe(true)
    expect(lostDeviceRemoval({ lastUsedDaysAgo: 400 }).staleAfterDays).toBe(90)
  })
})

describe('passkeyAndSecondFactor', () => {
  it('treats a verified passkey unlock as the factor', () => {
    const passkey = passkeyAndSecondFactor({
      unlockMethod: 'passkey',
      userVerification: true,
      adminRequiresAPasskey: false,
    })
    expect(passkey.asksForACode).toBe(false)
    expect(passkey.satisfiesTheRequirement).toBe(true)
    expect(passkey.namesTheMethodsInThePolicy).toBe(true)
  })

  it('asks for the factor on a password unlock and refuses a code under an admin passkey rule', () => {
    const password = passkeyAndSecondFactor({
      unlockMethod: 'password',
      userVerification: true,
      adminRequiresAPasskey: true,
    })
    expect(password.asksForACode).toBe(true)
    expect(password.aCodeSatisfiesAnAdminPasskeyRule).toBe(false)
    expect(
      passkeyAndSecondFactor({
        unlockMethod: 'passkey',
        userVerification: false,
        adminRequiresAPasskey: false,
      }).satisfiesTheRequirement,
    ).toBe(false)
  })
})

describe('unsupportedCredential', () => {
  it('marks it, offers a new one and keeps the wrapped key for ninety days', () => {
    const broken = unsupportedCredential({ platformCallFailed: true })
    expect(broken.markedUnsupported).toBe(true)
    expect(broken.offersANewPasskey).toBe(true)
    expect(broken.keepsTheWrappedKeyForDays).toBe(90)
    expect(broken.blocksThePasswordRoute).toBe(false)
    expect(broken.theMarkIsABestGuess).toBe(true)
  })

  it('leaves a working credential alone', () => {
    const fine = unsupportedCredential({ platformCallFailed: false })
    expect(fine.markedUnsupported).toBe(false)
    expect(fine.offersANewPasskey).toBe(false)
  })
})

describe('wrongVault', () => {
  it('refuses before any unwrap without naming the other vault', () => {
    const wrong = wrongVault({ credentialVaultId: 'v1', vaultId: 'v2' })
    expect(wrong.refusedBeforeAnyUnwrap).toBe(true)
    expect(wrong.namesTheOtherVault).toBe(false)
    expect(wrong.offersThePasswordRoute).toBe(true)
    expect(wrong.countsAsAFailure).toBe(false)
  })

  it('passes the matching vault', () => {
    expect(wrongVault({ credentialVaultId: 'v1', vaultId: 'v1' }).refusedBeforeAnyUnwrap).toBe(
      false,
    )
    expect(
      wrongVault({ credentialVaultId: 'v1', vaultId: 'v1' }).pickerShownWithSeveralVaults,
    ).toBe(true)
  })
})
