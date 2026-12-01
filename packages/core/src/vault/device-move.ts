/**
 * A vault that moves to a new phone (spec 27.98, ENC-970..979).
 *
 * The new device gets the vault through a pairing code and a confirmation phrase
 * from the old device, and the key travels inside a channel encrypted under a key
 * derived from that code. A person with no old device uses a recovery key or a
 * printed sheet, and there is no path that bypasses the key.
 */

export const DEVICE_MOVE_LIMITS = [
  'cannotMoveAVaultWithoutTheOldDeviceOrTheKey',
  'cannotCarryTwoVaultsInOnePairing',
  'cannotPairOnANetworkThatBlocksTheConnection',
  'cannotRemoveTheCopyOnTheOldDevice',
  'cannotPromiseAPairedDeviceIsThePerson',
  'cannotRecoverAPartialPairing',
] as const

export const PAIRING_MINUTES = 5
export const PAIRING_FAIL_SECONDS = 30

export function deviceMoveLimits(): readonly string[] {
  return DEVICE_MOVE_LIMITS
}

/** ENC-970: a pairing code and a phrase, with the key inside the channel. */
export function pairing(input: { phrasesMatch: boolean }): {
  codeAndPhrase: true
  keyEncryptedUnderTheCode: true
  theServerHoldsTheKeyInPlain: false
  phrasesMatch: boolean
  expiresInMinutes: number
  worksOnce: true
  recordedOnTheOldDevice: boolean
} {
  return {
    codeAndPhrase: true,
    keyEncryptedUnderTheCode: true,
    theServerHoldsTheKeyInPlain: false,
    phrasesMatch: input.phrasesMatch,
    expiresInMinutes: PAIRING_MINUTES,
    worksOnce: true,
    recordedOnTheOldDevice: input.phrasesMatch,
  }
}

/** ENC-971: what the old device sends, and nothing else. */
export function pairingMessage(): {
  fields: readonly string[]
  sendsTheAccountToken: false
  storesTheMessageAfterwards: false
  showsOneLineOfScope: true
  isARealGrant: true
} {
  return {
    fields: ['vaultKey', 'vaultId', 'payloadLocation'],
    sendsTheAccountToken: false,
    storesTheMessageAfterwards: false,
    showsOneLineOfScope: true,
    isARealGrant: true,
  }
}

/** ENC-972: a cancel leaves the new device with no key and no copy. */
export function pairingCancel(input: { timedOut: boolean }): {
  cancelOnBothDevices: true
  clearsTheNewDevice: true
  keyLeftOnTheNewDevice: false
  theCodeStopsWorking: true
  behavesAsACancel: boolean
  aNewPairingWorksAtOnce: true
} {
  return {
    cancelOnBothDevices: true,
    clearsTheNewDevice: true,
    keyLeftOnTheNewDevice: false,
    theCodeStopsWorking: true,
    behavesAsACancel: input.timedOut,
    aNewPairingWorksAtOnce: true,
  }
}

/** ENC-973: a new device that already holds another account keeps both. */
export function anotherAccountOnTheDevice(input: { accountsBefore: number }): {
  accountsAfter: number
  replacesTheExistingSlot: false
  storesTheKeysApart: true
  theOtherAccountsItemsStayReadable: true
  signsTheOtherAccountOut: false
} {
  return {
    accountsAfter: input.accountsBefore + 1,
    replacesTheExistingSlot: false,
    storesTheKeysApart: true,
    theOtherAccountsItemsStayReadable: true,
    signsTheOtherAccountOut: false,
  }
}

/** ENC-974: a pairing on a shared device turns the shared setting on. */
export function pairingOnSharedDevice(input: { deviceSettingAlreadyOn: boolean }): {
  offersTheSetting: true
  inheritsTheDeviceSetting: boolean
  turningItOffNeedsTheKey: true
  theClearActionCoversBothAccounts: true
  saysTheVaultIsTemporary: true
} {
  return {
    offersTheSetting: true,
    inheritsTheDeviceSetting: input.deviceSettingAlreadyOn,
    turningItOffNeedsTheKey: true,
    theClearActionCoversBothAccounts: true,
    saysTheVaultIsTemporary: true,
  }
}

/** ENC-975: a person with no old device. */
export function noOldDevice(input: { hasRecoveryKey: boolean; hasPrintedSheet: boolean }): {
  paths: readonly string[]
  supportUnlockOffered: false
  recordsTheSetupPath: boolean
  saysThereIsNoPath: boolean
} {
  const paths: string[] = []
  if (input.hasRecoveryKey) paths.push('recovery-key')
  if (input.hasPrintedSheet) paths.push('printed-sheet')
  return {
    paths,
    supportUnlockOffered: false,
    recordsTheSetupPath: paths.length > 0,
    saysThereIsNoPath: paths.length === 0,
  }
}

/** ENC-976: a pairing that cannot connect. */
export function pairingFailure(): {
  connectingState: true
  failsAfterSeconds: number
  causes: readonly string[]
  offersTheRecoveryPath: true
  retriesWithANewCodeInOneAction: true
  fallsBackToTheServer: false
  recordedAsAFailedPairing: true
} {
  return {
    connectingState: true,
    failsAfterSeconds: PAIRING_FAIL_SECONDS,
    causes: ['different networks', 'a firewall', 'an expired code'],
    offersTheRecoveryPath: true,
    retriesWithANewCodeInOneAction: true,
    fallsBackToTheServer: false,
    recordedAsAFailedPairing: true,
  }
}

/** ENC-977: a person with two vaults pairs them one at a time. */
export function twoVaults(input: { vaultsPaired: number }): {
  vaultsCarriedPerPairing: number
  needsASecondCode: boolean
  recordNamesTheVault: true
  theOldDeviceStaysUsable: true
  vaultsOnTheNewDevice: number
} {
  return {
    vaultsCarriedPerPairing: 1,
    needsASecondCode: input.vaultsPaired >= 1,
    recordNamesTheVault: true,
    theOldDeviceStaysUsable: true,
    vaultsOnTheNewDevice: input.vaultsPaired,
  }
}

/** ENC-978: a wipe during a pairing. */
export function wipeDuringPairing(input: { pairingCompleted: boolean }): {
  cancelsAnOpenPairing: boolean
  aCompletedPairingStands: boolean
  theNewDeviceIsEmpty: boolean
  listedAfterCompletion: boolean
} {
  return {
    cancelsAnOpenPairing: !input.pairingCompleted,
    aCompletedPairingStands: input.pairingCompleted,
    theNewDeviceIsEmpty: !input.pairingCompleted,
    listedAfterCompletion: input.pairingCompleted,
  }
}
