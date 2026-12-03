/**
 * A device with no secure storage (spec 27.56, ENC-550..559).
 *
 * The vault still works where the platform has no usable key store, and the
 * protection is then the PIN alone, with a higher derivation cost, a longer
 * minimum and a warning shown before enrolment. These functions take the
 * platform capability as input and state what the device gets and what it is
 * told; no key material passes through them.
 */

export type KeyStoreCapability = 'present' | 'presentButWeak' | 'absent'

export const WEAK_DEVICE_LIMITS = [
  'cannotProtectAgainstSomeoneWithTheDeviceGuessingThePin',
  'cannotAttestThatTheDeviceIsNotCompromised',
  'cannotDetectAModifiedAppBuildAsReliablyAsWithAttestation',
  'cannotPreventACloudBackupOfTheAppsPrivateFiles',
  'cannotMakeAShortPinSafe',
  'cannotMatchAHardwareBackedUnlockSpeedWithoutLoweringTheCost',
] as const

export const PIN_ONLY_ITERATIONS = 600000
export const PIN_ONLY_MIN_LENGTH = 8
export const WEAK_DEVICE_POLICY_WARNING_DAYS = 30
export const UNLOCK_TARGET_MS = 3000

export function weakDeviceLimits(): readonly string[] {
  return WEAK_DEVICE_LIMITS
}

/** ENC-550: one check, three results, read by everything else. */
export function keyStoreCapability(input: {
  platformReportsAStore: boolean
  storeCanBeAttested: boolean
}): {
  capability: KeyStoreCapability
  oneCheckFunction: true
  storedPerDevice: true
  recheckedAfterAPlatformUpgrade: true
  everyOtherPartReadsTheResult: true
} {
  const capability: KeyStoreCapability = !input.platformReportsAStore
    ? 'absent'
    : input.storeCanBeAttested
      ? 'present'
      : 'presentButWeak'
  return {
    capability,
    oneCheckFunction: true,
    storedPerDevice: true,
    recheckedAfterAPlatformUpgrade: true,
    everyOtherPartReadsTheResult: true,
  }
}

/** ENC-551: the PIN is the only secret, so the derivation cost is raised. */
export function pinOnlyWrap(input: { capability: KeyStoreCapability }): {
  iterations: number
  sameDerivationAsTheRecoveryRoute: true
  storedInTheAppsPrivateFiles: true
  routeRecorded: string
  rewrapsOnALaterDevice: boolean
  rewrapRecordsBothRoutes: true
  minimumPinLength: number
  pinLeavesTheDevice: false
} {
  const pinOnly = input.capability === 'absent'
  return {
    iterations: PIN_ONLY_ITERATIONS,
    sameDerivationAsTheRecoveryRoute: true,
    storedInTheAppsPrivateFiles: true,
    routeRecorded: pinOnly ? 'pinOnly' : 'keyStore',
    rewrapsOnALaterDevice: pinOnly,
    rewrapRecordsBothRoutes: true,
    minimumPinLength: PIN_ONLY_MIN_LENGTH,
    pinLeavesTheDevice: false,
  }
}

/** ENC-552: the warning before enrolment, and the record that it was shown. */
export function weakDeviceWarning(input: {
  capability: KeyStoreCapability
  warningShown: boolean
  borrowedDevice: boolean
}): {
  warningShown: boolean
  namesTheDeviceInOneSentence: boolean
  saysThePinIsTheOnlyProtection: boolean
  saysTheVaultStillEncryptsAndSyncs: boolean
  continueAvailable: boolean
  offersUseAnotherDevice: true
  recordedWithTheTime: boolean
  shownOncePerDevice: true
  extraBorrowedDeviceLine: boolean
} {
  const weak = input.capability !== 'present'
  return {
    warningShown: weak && input.warningShown,
    namesTheDeviceInOneSentence: weak,
    saysThePinIsTheOnlyProtection: weak,
    saysTheVaultStillEncryptsAndSyncs: true,
    continueAvailable: !weak || input.warningShown,
    offersUseAnotherDevice: true,
    recordedWithTheTime: weak && input.warningShown,
    shownOncePerDevice: true,
    extraBorrowedDeviceLine: input.borrowedDevice,
  }
}

/** ENC-553: a policy that requires a key store. */
export function weakDevicePolicy(input: {
  policyRequiresAKeyStore: boolean
  capability: KeyStoreCapability
  enrolledBeforeThePolicy: boolean
}): {
  mayUnlock: boolean
  mayReadNonVaultContent: true
  refusalNamesThePolicyClass: boolean
  offersTheDeviceList: boolean
  locksAnExistingDeviceOutImmediately: false
  warningDays: number
  policyChangeRecordedWithTheDeviceCount: true
} {
  const blocked = input.policyRequiresAKeyStore && input.capability !== 'present'
  return {
    mayUnlock: !blocked,
    mayReadNonVaultContent: true,
    refusalNamesThePolicyClass: blocked,
    offersTheDeviceList: blocked,
    locksAnExistingDeviceOutImmediately: false,
    warningDays: blocked && input.enrolledBeforeThePolicy ? WEAK_DEVICE_POLICY_WARNING_DAYS : 0,
    policyChangeRecordedWithTheDeviceCount: true,
  }
}

/** ENC-554: a store that works but cannot attest is weak, not trusted. */
export function unattestedStore(input: { platformReturnsAVerifiableAttestation: boolean }): {
  capability: KeyStoreCapability
  showsAHardwareBackedClaim: boolean
  usesTheStoreAnyway: boolean
  recordStatesStoreWithoutAttestation: boolean
  recheckedAfterAnUpgrade: true
  deviceListStates: readonly string[]
} {
  return {
    capability: input.platformReturnsAVerifiableAttestation ? 'present' : 'presentButWeak',
    showsAHardwareBackedClaim: input.platformReturnsAVerifiableAttestation,
    usesTheStoreAnyway: true,
    recordStatesStoreWithoutAttestation: !input.platformReturnsAVerifiableAttestation,
    recheckedAfterAnUpgrade: true,
    deviceListStates: ['hardware', 'storeWithoutAttestation', 'none'],
  }
}

/** ENC-555: a borrowed device, and a mode that leaves nothing behind. */
export function borrowedDevice(input: { sessionOnlyMode: boolean }): {
  showsTheExtraLine: true
  offersSessionOnlyMode: true
  writesAWrappedKeyToTheDevice: boolean
  survivesARestart: boolean
  asksForThePinAfterEveryRestart: boolean
  kioskRulesUnchanged: true
  choiceIsPerDeviceAndNotSynced: true
} {
  return {
    showsTheExtraLine: true,
    offersSessionOnlyMode: true,
    writesAWrappedKeyToTheDevice: !input.sessionOnlyMode,
    survivesARestart: !input.sessionOnlyMode,
    asksForThePinAfterEveryRestart: input.sessionOnlyMode,
    kioskRulesUnchanged: true,
    choiceIsPerDeviceAndNotSynced: true,
  }
}

/** ENC-556: the cost is measured and stated, never lowered to meet a target. */
export function weakDeviceUnlockTime(input: { measuredMs: number }): {
  targetMs: number
  showsAProgressLine: boolean
  lowersTheIterationCount: false
  iterationCountIsAConstant: true
  measuredTimeRecordedWithoutThePin: true
  missesTheTarget: boolean
  listedAsSlowNotBlocked: boolean
} {
  return {
    targetMs: UNLOCK_TARGET_MS,
    showsAProgressLine: input.measuredMs > UNLOCK_TARGET_MS,
    lowersTheIterationCount: false,
    iterationCountIsAConstant: true,
    measuredTimeRecordedWithoutThePin: true,
    missesTheTarget: input.measuredMs > UNLOCK_TARGET_MS,
    listedAsSlowNotBlocked: input.measuredMs > UNLOCK_TARGET_MS * 2,
  }
}

/** ENC-557: moving to a better device is an enrolment, not a rotation. */
export function moveToBetterDevice(input: { oldDeviceRemoved: boolean }): {
  isARotation: false
  epochUnchanged: true
  oldWrapDeletedOnRemoval: boolean
  removalRecorded: boolean
  oldDeviceKeepsAccessUntilRemoved: boolean
  showsBothDevices: true
  tellsThePersonTheOldDeviceStillHoldsTheKey: boolean
  newRouteRecorded: true
} {
  return {
    isARotation: false,
    epochUnchanged: true,
    oldWrapDeletedOnRemoval: input.oldDeviceRemoved,
    removalRecorded: input.oldDeviceRemoved,
    oldDeviceKeepsAccessUntilRemoved: !input.oldDeviceRemoved,
    showsBothDevices: true,
    tellsThePersonTheOldDeviceStillHoldsTheKey: !input.oldDeviceRemoved,
    newRouteRecorded: true,
  }
}

/** ENC-558: the device record, and nothing an attacker can use. */
export function deviceRecord(input: { lastUnlockHour: number }): {
  fields: readonly string[]
  holdsKeyMaterial: false
  holdsAFingerprint: false
  holdsAPinDerivedValue: false
  lastUnlockStoredToTheHour: boolean
  readableByThePerson: true
  readableByAnAdminForAManagedDevice: true
  deletedWithTheDevice: true
} {
  return {
    fields: [
      'deviceName',
      'platform',
      'capabilityState',
      'wrapRoute',
      'lastUnlockHour',
      'sessionOnly',
    ],
    holdsKeyMaterial: false,
    holdsAFingerprint: false,
    holdsAPinDerivedValue: false,
    lastUnlockStoredToTheHour: Number.isInteger(input.lastUnlockHour),
    readableByThePerson: true,
    readableByAnAdminForAManagedDevice: true,
    deletedWithTheDevice: true,
  }
}
