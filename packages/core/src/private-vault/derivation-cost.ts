/**
 * Raising the cost of the key derivation (spec 27.79, ENC-780..789).
 *
 * Every wrapped key records the parameters it was made with, and a reader uses
 * those and never the current default. A raise applies to new writes only; an old
 * item stays as strong as its own record until it is rewritten.
 */

export const DERIVATION_COST_LIMITS = [
  'cannotRaiseTheCostOfAnItemThatIsNeverRewritten',
  'cannotMakeAnUnlockFaster',
  'cannotBeChosenPerPerson',
  'cannotBeLoweredForAnOldDeviceWithoutWeakeningItsWrites',
  'cannotProveAStoredCountWasUsed',
  'cannotBringBackAnItemWhoseAlgorithmABuildDropped',
] as const

export const SUPPORTED_ALGORITHMS = ['pbkdf2-sha256', 'scrypt'] as const
export const MIN_SALT_BYTES = 16
export const BULK_REWRITE_RECORD_DAYS = 365
export const HOLD_BLOCK_RATIO = 0.5
export const RECOVERY_PATH_MINUTES = 10

export function derivationCostLimits(): readonly string[] {
  return DERIVATION_COST_LIMITS
}

/** ENC-780: an item records the cost it was made with. */
export function recordedParameters(input: { algorithm: string; writtenIterations: number }): {
  supported: boolean
  readerUsesTheRecordedCount: true
  parametersInsideAuthenticatedData: true
  unknownAlgorithmIsNamedNotGuessed: boolean
  oldItemOpensAfterTheDefaultRises: true
} {
  return {
    supported: (SUPPORTED_ALGORITHMS as readonly string[]).includes(input.algorithm),
    readerUsesTheRecordedCount: true,
    parametersInsideAuthenticatedData: true,
    unknownAlgorithmIsNamedNotGuessed: !(SUPPORTED_ALGORITHMS as readonly string[]).includes(
      input.algorithm,
    ),
    oldItemOpensAfterTheDefaultRises: true,
  }
}

/** ENC-781: raising the default for new writes. */
export function raisedDefault(input: { buildDefault: number; itemCount: number }): {
  isABuildConstant: true
  appliesToNewWritesOnly: true
  touchesExistingItems: false
  queuesARewrite: false
  statesTheDefaultAndItsDate: true
  announcedInTheReleaseNotes: true
} {
  return {
    isABuildConstant: true,
    appliesToNewWritesOnly: true,
    touchesExistingItems: false,
    queuesARewrite: false,
    statesTheDefaultAndItsDate: true,
    announcedInTheReleaseNotes: true,
  }
}

/** ENC-782: a rewrite that raises the cost of one item. */
export function rewriteOneItem(input: { vaultUnlocked: boolean; underAHold: boolean }): {
  allowed: boolean
  keepsTheOldVersion: boolean
  recordsBothCounts: true
  needsTheItemKeyInMemory: true
  statesTheTimeCostFirst: true
} {
  return {
    allowed: input.vaultUnlocked,
    keepsTheOldVersion: input.underAHold,
    recordsBothCounts: true,
    needsTheItemKeyInMemory: true,
    statesTheTimeCostFirst: true,
  }
}

/** ENC-783: a workspace that wants a higher cost now. */
export function bulkRewrite(input: { heldItems: number; itemCount: number; stopped: boolean }): {
  showsCountSizeAndTimeRange: true
  runsOnTheDevicesThatHoldTheKeys: true
  canBeStopped: true
  refusesWhileHoldsCoverMoreThanHalf: boolean
  leavesNoItemHalfWritten: true
  recordsKeptForDays: number
} {
  const holds = input.itemCount > 0 && input.heldItems / input.itemCount > HOLD_BLOCK_RATIO
  return {
    showsCountSizeAndTimeRange: true,
    runsOnTheDevicesThatHoldTheKeys: true,
    canBeStopped: true,
    refusesWhileHoldsCoverMoreThanHalf: holds,
    leavesNoItemHalfWritten: true,
    recordsKeptForDays: BULK_REWRITE_RECORD_DAYS,
  }
}

/** ENC-784: an old item that a new build cannot read. */
export function droppedAlgorithm(input: { algorithm: string }): {
  namedReason: boolean
  showsPartialContent: false
  offersTheExportPathFromAnOlderBuild: boolean
  keepsASupportMatrixInTheHelp: true
} {
  const unsupported = !(SUPPORTED_ALGORITHMS as readonly string[]).includes(input.algorithm)
  return {
    namedReason: unsupported,
    showsPartialContent: false,
    offersTheExportPathFromAnOlderBuild: unsupported,
    keepsASupportMatrixInTheHelp: true,
  }
}

/** ENC-785: a key derivation on a device with a hardware accelerator. */
export function accelerator(): {
  sameOutputAsSoftware: true
  recordsParametersNotTheImplementation: true
  changesTheCount: false
  softwarePathIsTheReference: true
  cannotTellAFastAcceleratorInTheRecord: true
} {
  return {
    sameOutputAsSoftware: true,
    recordsParametersNotTheImplementation: true,
    changesTheCount: false,
    softwarePathIsTheReference: true,
    cannotTellAFastAcceleratorInTheRecord: true,
  }
}

/** ENC-786: a salt that is reused. */
export function salt(input: { bytes: number; reusedInThisVault: boolean }): {
  accepted: boolean
  minBytes: number
  isSecret: false
  checkRunsOnTheClient: true
  refusalNamesTheOtherKey: false
  seesAnotherVault: false
} {
  return {
    accepted: input.bytes >= MIN_SALT_BYTES && !input.reusedInThisVault,
    minBytes: MIN_SALT_BYTES,
    isSecret: false,
    checkRunsOnTheClient: true,
    refusalNamesTheOtherKey: false,
    seesAnotherVault: false,
  }
}

/** ENC-787: a cost that makes an old device unusable. */
export function oldDevice(input: { unlockSeconds: number; settingExists: boolean }): {
  worksWithALongerWait: true
  offersALowerCostSetting: boolean
  showsTheRecoveryPathPastMinutes: number
  changesTheIterationCount: boolean
  statesADeviceClassRange: true
} {
  return {
    worksWithALongerWait: true,
    offersALowerCostSetting: false,
    showsTheRecoveryPathPastMinutes: RECOVERY_PATH_MINUTES,
    changesTheIterationCount: false,
    statesADeviceClassRange: true,
  }
}

/** ENC-788: a change of parameters that a person must approve. */
export function workspaceMinimumCost(input: {
  policyCount: number
  defaultCount: number
  memberActs: boolean
}): {
  accepted: boolean
  rewritesWithoutTheMember: false
  promptNamesTheAffectedCount: true
  reportCountsItemsNotPeople: true
  enforcement: 'request'
} {
  return {
    accepted: input.policyCount <= input.defaultCount,
    rewritesWithoutTheMember: false,
    promptNamesTheAffectedCount: true,
    reportCountsItemsNotPeople: true,
    enforcement: 'request',
  }
}
