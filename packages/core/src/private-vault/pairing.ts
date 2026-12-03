/**
 * Pairing a second device (spec 27.74, ENC-730..739).
 *
 * Pairing sends the vault key wrapped to the new device's ephemeral key and
 * nothing else; items arrive by sync afterwards. The code, the attempt count and
 * the four compared words are the defence on an untrusted network.
 */

export const PAIRING_CODE_MINUTES = 5
export const PAIRING_ATTEMPTS = 3
export const PAIRING_WORDS = 4
export const PAIRING_WORDLIST_SIZE = 2048
export const PENDING_PAIRING_DAYS = 30
export const STALE_DEVICE_DAYS = 60

export const PAIRING_LIMITS = [
  'cannotProveThePersonIsTheOwnerOnlyThatSomeoneCouldOpenTheOldDevice',
  'cannotProtectAgainstACompromisedOldDevice',
  'cannotRecoverWithoutTheOldDeviceAndTheRecoveryKey',
  'cannotStopAConfirmationWithoutComparison',
  'cannotKeepAPairedDeviceFromReadingEverythingItSyncs',
  'cannotRemoveWhatAPairedDeviceAlreadySynced',
] as const

export function pairingLimits(): readonly string[] {
  return PAIRING_LIMITS
}

/** ENC-730: a pairing code that lives for five minutes. */
export function pairingCode(input: { ageMinutes: number; used: boolean; wrongAttempts: number }): {
  accepted: boolean
  lifeMinutes: number
  singleUse: true
  endsBothSidesAfterWrongAttempts: number
  oldDeviceMustBeUnlocked: true
} {
  return {
    accepted:
      input.ageMinutes < PAIRING_CODE_MINUTES &&
      !input.used &&
      input.wrongAttempts < PAIRING_ATTEMPTS,
    lifeMinutes: PAIRING_CODE_MINUTES,
    singleUse: true,
    endsBothSidesAfterWrongAttempts: PAIRING_ATTEMPTS,
    oldDeviceMustBeUnlocked: true,
  }
}

/** ENC-731: what actually moves at pairing. */
export function whatMoves(): {
  sendsTheVaultKeyWrapped: true
  sendsItems: false
  sendsItemKeys: false
  sendsTheNameIndex: false
  readableBeforeTheFirstSync: false
  discardsTheEphemeralKeyPair: true
  newDeviceTrustsTheOldOneCompletely: true
} {
  return {
    sendsTheVaultKeyWrapped: true,
    sendsItems: false,
    sendsItemKeys: false,
    sendsTheNameIndex: false,
    readableBeforeTheFirstSync: false,
    discardsTheEphemeralKeyPair: true,
    newDeviceTrustsTheOldOneCompletely: true,
  }
}

/** ENC-732: two devices that compare words. */
export function comparedWords(input: { publicKeysMatch: boolean }): {
  words: number
  wordlistSize: number
  wordsDifferWhenADeviceSitsInTheMiddle: boolean
  asksForConfirmationBeforeWrapping: true
  shownAsText: true
  readAloudByTheProduct: false
} {
  return {
    words: PAIRING_WORDS,
    wordlistSize: PAIRING_WORDLIST_SIZE,
    wordsDifferWhenADeviceSitsInTheMiddle: !input.publicKeysMatch,
    asksForConfirmationBeforeWrapping: true,
    shownAsText: true,
    readAloudByTheProduct: false,
  }
}

/** ENC-733: a pairing the person did not start. */
export function unexpectedPairing(input: { denied: boolean; denialsInAnHour: number }): {
  namesTheRequestTime: true
  namesTheOtherDevice: false
  endsTheAttemptAtOnce: boolean
  recordsTheDenial: boolean
  showsOneLineAtDenials: number
  promptLifeMinutes: number
} {
  return {
    namesTheRequestTime: true,
    namesTheOtherDevice: false,
    endsTheAttemptAtOnce: input.denied,
    recordsTheDenial: input.denied,
    showsOneLineAtDenials: input.denialsInAnHour >= 3 ? 3 : Number.POSITIVE_INFINITY,
    promptLifeMinutes: PAIRING_CODE_MINUTES,
  }
}

/** ENC-734: pairing when the old device is gone. */
export function recoveryInsteadOfPairing(input: {
  hasOldDevice: boolean
  hasRecoveryKey: boolean
}): {
  usesTheRecoveryPath: boolean
  createsANewVaultKey: false
  worksWithoutAnotherDevice: boolean
  tellsEveryOtherDeviceOnTheNextSync: true
  hasAnyPath: boolean
} {
  const recovery = !input.hasOldDevice && input.hasRecoveryKey
  return {
    usesTheRecoveryPath: recovery,
    createsANewVaultKey: false,
    worksWithoutAnotherDevice: recovery,
    tellsEveryOtherDeviceOnTheNextSync: true,
    hasAnyPath: input.hasOldDevice || input.hasRecoveryKey,
  }
}

/** ENC-735: the list of paired devices. */
export function pairedDeviceList(input: { lastSyncDaysAgo: number; removed: boolean }): {
  showsNamePairingDateAndLastSync: true
  removalEndsSessionsAndSync: boolean
  changesTheVaultKey: false
  removedDeviceKeepsWhatItSynced: true
  marksStale: boolean
  staleAfterDays: number
} {
  return {
    showsNamePairingDateAndLastSync: true,
    removalEndsSessionsAndSync: input.removed,
    changesTheVaultKey: false,
    removedDeviceKeepsWhatItSynced: true,
    marksStale: input.lastSyncDaysAgo >= STALE_DEVICE_DAYS,
    staleAfterDays: STALE_DEVICE_DAYS,
  }
}

/** ENC-736: pairing over a network someone is watching. */
export function watchedNetwork(input: { publicKeyReplaced: boolean; plainConnection: boolean }): {
  carriesKeyMaterial: false
  wordsMismatch: boolean
  refusesAPlainConnection: boolean
  sendsTheCodeOverTheNetwork: false
  anObserverWithBothScreensHasEverything: true
} {
  return {
    carriesKeyMaterial: false,
    wordsMismatch: input.publicKeyReplaced,
    refusesAPlainConnection: input.plainConnection,
    sendsTheCodeOverTheNetwork: false,
    anObserverWithBothScreensHasEverything: true,
  }
}

/** ENC-737: pairing a device with no keyboard. */
export function reversedDirection(input: { hasKeyboard: boolean; hasScreen: boolean }): {
  canPair: boolean
  generatesTheCode: boolean
  lifeAndAttemptsUnchanged: true
  showsTheWords: boolean
  warnsAboutAPublicScreen: boolean
} {
  return {
    canPair: input.hasKeyboard || input.hasScreen,
    generatesTheCode: !input.hasKeyboard && input.hasScreen,
    lifeAndAttemptsUnchanged: true,
    showsTheWords: input.hasKeyboard || input.hasScreen,
    warnsAboutAPublicScreen: !input.hasKeyboard,
  }
}

/** ENC-738: a paired device that never syncs. */
export function pendingPairing(input: { synced: boolean; daysSincePairing: number }): {
  state: 'pending' | 'active' | 'removed'
  canReadItems: boolean
  removalIsARekey: false
  removedAfterDays: number
  holdingTheVaultKeyIsStillARisk: boolean
} {
  let state: 'pending' | 'active' | 'removed'
  if (input.synced) state = 'active'
  else if (input.daysSincePairing >= PENDING_PAIRING_DAYS) state = 'removed'
  else state = 'pending'
  return {
    state,
    canReadItems: input.synced,
    removalIsARekey: false,
    removedAfterDays: PENDING_PAIRING_DAYS,
    holdingTheVaultKeyIsStillARisk: state === 'pending',
  }
}
