import { describe, expect, it } from 'vitest'
import {
  PAIRING_ATTEMPTS,
  PAIRING_CODE_MINUTES,
  PAIRING_LIMITS,
  PAIRING_WORDS,
  PAIRING_WORDLIST_SIZE,
  PENDING_PAIRING_DAYS,
  STALE_DEVICE_DAYS,
  comparedWords,
  pairingCode,
  pairingLimits,
  pairedDeviceList,
  pendingPairing,
  recoveryInsteadOfPairing,
  reversedDirection,
  unexpectedPairing,
  watchedNetwork,
  whatMoves,
} from '../src/private-vault/pairing'

describe('pairing limits', () => {
  it('states the six things pairing cannot promise', () => {
    expect(pairingLimits()).toEqual(PAIRING_LIMITS)
    expect(PAIRING_LIMITS.length).toBe(6)
    expect(PAIRING_CODE_MINUTES).toBe(5)
    expect(PAIRING_ATTEMPTS).toBe(3)
  })
})

describe('pairingCode', () => {
  it('accepts a fresh single use code', () => {
    const fresh = pairingCode({ ageMinutes: 1, used: false, wrongAttempts: 0 })
    expect(fresh.accepted).toBe(true)
    expect(fresh.lifeMinutes).toBe(5)
    expect(fresh.singleUse).toBe(true)
    expect(fresh.oldDeviceMustBeUnlocked).toBe(true)
  })

  it('refuses an expired, used or exhausted code', () => {
    expect(pairingCode({ ageMinutes: 5, used: false, wrongAttempts: 0 }).accepted).toBe(false)
    expect(pairingCode({ ageMinutes: 1, used: true, wrongAttempts: 0 }).accepted).toBe(false)
    expect(pairingCode({ ageMinutes: 1, used: false, wrongAttempts: 3 }).accepted).toBe(false)
    expect(pairingCode({ ageMinutes: 1, used: false, wrongAttempts: 2 }).accepted).toBe(true)
    expect(
      pairingCode({ ageMinutes: 1, used: false, wrongAttempts: 0 }).endsBothSidesAfterWrongAttempts,
    ).toBe(3)
  })
})

describe('whatMoves', () => {
  it('sends the wrapped vault key and nothing else', () => {
    const moves = whatMoves()
    expect(moves.sendsTheVaultKeyWrapped).toBe(true)
    expect(moves.sendsItems).toBe(false)
    expect(moves.sendsItemKeys).toBe(false)
    expect(moves.sendsTheNameIndex).toBe(false)
    expect(moves.readableBeforeTheFirstSync).toBe(false)
  })

  it('discards the ephemeral pair and trusts the old device', () => {
    expect(whatMoves().discardsTheEphemeralKeyPair).toBe(true)
    expect(whatMoves().newDeviceTrustsTheOldOneCompletely).toBe(true)
  })
})

describe('comparedWords', () => {
  it('uses four words from a fixed table', () => {
    const words = comparedWords({ publicKeysMatch: true })
    expect(words.words).toBe(PAIRING_WORDS)
    expect(words.wordlistSize).toBe(PAIRING_WORDLIST_SIZE)
    expect(words.asksForConfirmationBeforeWrapping).toBe(true)
    expect(words.shownAsText).toBe(true)
    expect(words.readAloudByTheProduct).toBe(false)
  })

  it('differs when a device sits in the middle', () => {
    expect(comparedWords({ publicKeysMatch: true }).wordsDifferWhenADeviceSitsInTheMiddle).toBe(
      false,
    )
    expect(comparedWords({ publicKeysMatch: false }).wordsDifferWhenADeviceSitsInTheMiddle).toBe(
      true,
    )
  })
})

describe('unexpectedPairing', () => {
  it('names the time and nothing about the other device', () => {
    const denied = unexpectedPairing({ denied: true, denialsInAnHour: 1 })
    expect(denied.namesTheRequestTime).toBe(true)
    expect(denied.namesTheOtherDevice).toBe(false)
    expect(denied.endsTheAttemptAtOnce).toBe(true)
    expect(denied.recordsTheDenial).toBe(true)
    expect(denied.promptLifeMinutes).toBe(5)
  })

  it('shows one activity line at three denials in an hour', () => {
    expect(unexpectedPairing({ denied: true, denialsInAnHour: 3 }).showsOneLineAtDenials).toBe(3)
    expect(unexpectedPairing({ denied: true, denialsInAnHour: 2 }).showsOneLineAtDenials).toBe(
      Number.POSITIVE_INFINITY,
    )
    expect(unexpectedPairing({ denied: false, denialsInAnHour: 0 }).endsTheAttemptAtOnce).toBe(
      false,
    )
  })
})

describe('recoveryInsteadOfPairing', () => {
  it('uses the recovery key when there is no old device', () => {
    const recovery = recoveryInsteadOfPairing({ hasOldDevice: false, hasRecoveryKey: true })
    expect(recovery.usesTheRecoveryPath).toBe(true)
    expect(recovery.createsANewVaultKey).toBe(false)
    expect(recovery.worksWithoutAnotherDevice).toBe(true)
    expect(recovery.tellsEveryOtherDeviceOnTheNextSync).toBe(true)
  })

  it('says plainly when there is no path', () => {
    expect(
      recoveryInsteadOfPairing({ hasOldDevice: false, hasRecoveryKey: false }).hasAnyPath,
    ).toBe(false)
    expect(recoveryInsteadOfPairing({ hasOldDevice: true, hasRecoveryKey: false }).hasAnyPath).toBe(
      true,
    )
    expect(
      recoveryInsteadOfPairing({ hasOldDevice: true, hasRecoveryKey: true }).usesTheRecoveryPath,
    ).toBe(false)
  })
})

describe('pairedDeviceList', () => {
  it('lists every device and removes one without a rekey', () => {
    const listed = pairedDeviceList({ lastSyncDaysAgo: 1, removed: false })
    expect(listed.showsNamePairingDateAndLastSync).toBe(true)
    expect(listed.changesTheVaultKey).toBe(false)
    expect(listed.removedDeviceKeepsWhatItSynced).toBe(true)
    expect(pairedDeviceList({ lastSyncDaysAgo: 1, removed: true }).removalEndsSessionsAndSync).toBe(
      true,
    )
  })

  it('marks a device stale after sixty days without removing it', () => {
    expect(pairedDeviceList({ lastSyncDaysAgo: 59, removed: false }).marksStale).toBe(false)
    expect(pairedDeviceList({ lastSyncDaysAgo: 60, removed: false }).marksStale).toBe(true)
    expect(pairedDeviceList({ lastSyncDaysAgo: 90, removed: false }).staleAfterDays).toBe(
      STALE_DEVICE_DAYS,
    )
  })
})

describe('watchedNetwork', () => {
  it('carries no key material and keeps the code off the wire', () => {
    const watched = watchedNetwork({ publicKeyReplaced: true, plainConnection: true })
    expect(watched.carriesKeyMaterial).toBe(false)
    expect(watched.wordsMismatch).toBe(true)
    expect(watched.refusesAPlainConnection).toBe(true)
    expect(watched.sendsTheCodeOverTheNetwork).toBe(false)
    expect(watched.anObserverWithBothScreensHasEverything).toBe(true)
  })

  it('passes an honest relay on a protected connection', () => {
    const clean = watchedNetwork({ publicKeyReplaced: false, plainConnection: false })
    expect(clean.wordsMismatch).toBe(false)
    expect(clean.refusesAPlainConnection).toBe(false)
  })
})

describe('reversedDirection', () => {
  it('lets a screen only device show the code', () => {
    const screenOnly = reversedDirection({ hasKeyboard: false, hasScreen: true })
    expect(screenOnly.canPair).toBe(true)
    expect(screenOnly.generatesTheCode).toBe(true)
    expect(screenOnly.warnsAboutAPublicScreen).toBe(true)
    expect(screenOnly.showsTheWords).toBe(true)
  })

  it('keeps the same life and attempts when the direction reverses', () => {
    const keyboard = reversedDirection({ hasKeyboard: true, hasScreen: true })
    expect(keyboard.generatesTheCode).toBe(false)
    expect(keyboard.lifeAndAttemptsUnchanged).toBe(true)
    expect(reversedDirection({ hasKeyboard: false, hasScreen: false }).canPair).toBe(false)
  })
})

describe('pendingPairing', () => {
  it('starts pending and becomes active at the first sync', () => {
    expect(pendingPairing({ synced: false, daysSincePairing: 1 }).state).toBe('pending')
    expect(pendingPairing({ synced: true, daysSincePairing: 1 }).state).toBe('active')
    expect(pendingPairing({ synced: false, daysSincePairing: 1 }).canReadItems).toBe(false)
  })

  it('removes a pending device after thirty days without a sync', () => {
    expect(pendingPairing({ synced: false, daysSincePairing: 29 }).state).toBe('pending')
    expect(pendingPairing({ synced: false, daysSincePairing: 30 }).state).toBe('removed')
    const removed = pendingPairing({ synced: false, daysSincePairing: 40 })
    expect(removed.removalIsARekey).toBe(false)
    expect(removed.removedAfterDays).toBe(PENDING_PAIRING_DAYS)
    expect(
      pendingPairing({ synced: false, daysSincePairing: 3 }).holdingTheVaultKeyIsStillARisk,
    ).toBe(true)
  })
})
