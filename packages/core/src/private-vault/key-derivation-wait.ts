/**
 * Deriving a key on a slow device (spec 27.71, ENC-700..709).
 *
 * The derivation cost is fixed everywhere and the wait is shown honestly: three
 * named stages, no percentage, a spinner with a per device estimate, and no path
 * that lowers the iteration count for a slow device. These functions take the
 * device and stage state as input.
 */

export const DERIVATION_LIMITS = [
  'cannotMakeTheDerivationFastWithoutLoweringTheProtection',
  'cannotPromiseTheEstimate',
  'cannotResumeACancelledDerivation',
  'cannotUnlockADeviceThatNeverFinishes',
  'cannotHideTheWaitFromAPersonWatchingTheScreen',
  'cannotTellASlowDeviceFromAThrottledOne',
] as const

export const PBKDF2_ITERATIONS = 210000
export const SLOW_STAGE_SECONDS = 20
export const CANCEL_AFTER_SECONDS = 5
export const BUSY_FACTOR = 3
export const DEFAULT_SESSION_HOURS = 12
export const SHARED_SESSION_HOURS = 1
export const VERY_SLOW_SECONDS = 60

export function derivationLimits(): readonly string[] {
  return DERIVATION_LIMITS
}

/** ENC-700: one cost, and a wait that is shown. */
export function derivationCost(input: { deviceEstimateMs: number | null }): {
  iterations: number
  lowersTheCostForASlowDevice: false
  showsAnEstimate: boolean
  estimateFromThisDevice: boolean
  estimateFromTheTable: boolean
  runsOffTheMainThread: true
  storedPerDevice: true
} {
  const fromDevice = input.deviceEstimateMs !== null
  return {
    iterations: PBKDF2_ITERATIONS,
    lowersTheCostForASlowDevice: false,
    showsAnEstimate: true,
    estimateFromThisDevice: fromDevice,
    estimateFromTheTable: !fromDevice,
    runsOffTheMainThread: true,
    storedPerDevice: true,
  }
}

/** ENC-701: three named stages and no percentage. */
export function derivationStages(input: { stage: 'reading' | 'deriving' | 'unwrapping' }): {
  stages: readonly string[]
  showsAPercentage: false
  stillWorkingAfterSeconds: number
  namesTheFailedStage: true
} {
  return {
    stages: ['reading', 'deriving', 'unwrapping'],
    showsAPercentage: false,
    stillWorkingAfterSeconds: SLOW_STAGE_SECONDS,
    namesTheFailedStage: true,
  }
}

/** ENC-702: a killed derivation leaves nothing behind. */
export function derivationKilled(input: { failuresInARow: number }): {
  leavesAPartialKey: false
  nextAttemptStartsClean: true
  writesToStorage: false
  offersARetry: true
  offersTheRecoveryKeyPath: boolean
  failureCountResetsOnSuccess: true
} {
  return {
    leavesAPartialKey: false,
    nextAttemptStartsClean: true,
    writesToStorage: false,
    offersARetry: true,
    offersTheRecoveryKeyPath: input.failuresInARow >= 3,
    failureCountResetsOnSuccess: true,
  }
}

/** ENC-703: a busy device is slower, not weaker. */
export function busyDevice(input: { durationMs: number; estimateMs: number }): {
  showsABusyLine: boolean
  suggestsLoweringTheCost: false
  lowersTheStoredEstimate: false
  costUnchanged: true
  lineShownOncePerUnlock: true
} {
  return {
    showsABusyLine: input.durationMs > input.estimateMs * BUSY_FACTOR,
    suggestsLoweringTheCost: false,
    lowersTheStoredEstimate: false,
    costUnchanged: true,
    lineShownOncePerUnlock: true,
  }
}

/** ENC-704: cancel stops the work and counts as nothing. */
export function cancelUnlock(input: { stage: 'reading' | 'deriving' | 'unwrapping' }): {
  cancelOffered: boolean
  offeredAfterSeconds: number
  discardsTheWork: true
  countsAsAFailure: false
  leavesAKeyInMemory: false
  restartsFromTheBeginning: true
} {
  return {
    cancelOffered: input.stage !== 'unwrapping',
    offeredAfterSeconds: CANCEL_AFTER_SECONDS,
    discardsTheWork: true,
    countsAsAFailure: false,
    leavesAKeyInMemory: false,
    restartsFromTheBeginning: true,
  }
}

/** ENC-705: a slow device that is the only device. */
export function onlyDevice(input: { unlockSeconds: number; sessionOpen: boolean }): {
  derivesAgainWithinTheSession: boolean
  sessionHours: number
  offersTheRecoveryKeyPath: boolean
  exportWorksTheSame: true
  helpStatesARange: true
  extendsTheDefaultSession: false
} {
  return {
    derivesAgainWithinTheSession: !input.sessionOpen,
    sessionHours: DEFAULT_SESSION_HOURS,
    offersTheRecoveryKeyPath: input.unlockSeconds > VERY_SLOW_SECONDS,
    exportWorksTheSame: true,
    helpStatesARange: true,
    extendsTheDefaultSession: false,
  }
}

/** ENC-706: a shared machine, a short session and the same cost. */
export function sharedMachine(input: { sharedDevice: boolean }): {
  sessionHours: number
  iterations: number
  saysTheSessionIsShort: boolean
  offersToRememberTheKey: boolean
  clearsTheKeyAtSessionEnd: true
} {
  return {
    sessionHours: input.sharedDevice ? SHARED_SESSION_HOURS : DEFAULT_SESSION_HOURS,
    iterations: PBKDF2_ITERATIONS,
    saysTheSessionIsShort: input.sharedDevice,
    offersToRememberTheKey: !input.sharedDevice,
    clearsTheKeyAtSessionEnd: true,
  }
}

/** ENC-707: the factor comes before the expensive step. */
export function secondFactor(input: { factorValid: boolean }): {
  order: readonly string[]
  startsTheDerivation: boolean
  reportsAWrongFactorFirst: true
  estimatesStoredSeparately: true
  networkFactorShowsItsOwnLine: true
} {
  return {
    order: ['factor', 'derivation'],
    startsTheDerivation: input.factorValid,
    reportsAWrongFactorFirst: true,
    estimatesStoredSeparately: true,
    networkFactorShowsItsOwnLine: true,
  }
}

/** ENC-708: the measurement comes from the monotonic counter. */
export function measuredDuration(input: { counterReset: boolean }): {
  usesTheMonotonicCounter: true
  aClockJumpChangesTheMeasurement: false
  dropsTheEstimateOnACounterReset: boolean
  fallsBackToTheTable: boolean
  correctsAMismatchedEstimate: false
} {
  return {
    usesTheMonotonicCounter: true,
    aClockJumpChangesTheMeasurement: false,
    dropsTheEstimateOnACounterReset: input.counterReset,
    fallsBackToTheTable: input.counterReset,
    correctsAMismatchedEstimate: false,
  }
}
