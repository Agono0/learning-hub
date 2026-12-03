/**
 * When a key may be exposed (spec 27.33, ENC-320..329).
 *
 * A signal opens an assessment and changes no key by itself. The response
 * freezes new writes under a fresh key, re-keys what already exists in
 * batches, marks a suspect device rather than trusting or cutting it off, and
 * records what was decided. The same module says what the response cannot undo.
 * Nothing here generates keys or re-encrypts: callers supply the signal, the
 * counts and the custodian state.
 */

export const REKEY_BATCH_SIZE = 200

export const COMPROMISE_SIGNALS = [
  'deviceReportsItsOwnKeyCopiedOrBackedUpOutsideTheProduct',
  'personReportsALostDeviceThatWasUnlocked',
  'wrapFailsToOpenRepeatedly',
  'chainMismatchAppears',
  'supportCaseDescribesASharedKey',
] as const

export const COMPROMISE_LIMITS = [
  'cannotUndoWhatWasReadBeforeTheResponseStarted',
  'cannotDetectAKeyThatWasCopiedAndNeverUsed',
  'cannotReachACopyKeptOutsideTheProduct',
  'cannotShortenTheExposureWindowThatAlreadyPassed',
  'cannotGuaranteeThatEveryDeviceRekeyedEverything',
] as const

export function compromiseSignals(): readonly string[] {
  return COMPROMISE_SIGNALS
}

export function compromiseLimits(): readonly string[] {
  return COMPROMISE_LIMITS
}

/** ENC-320: a signal opens an assessment and changes no key. */
export function assessment(input: { signal: string }): {
  opened: boolean
  signalRecorded: boolean
  changesAnyKey: false
  personTriggered: boolean
  canBeClosedWithAReason: true
} {
  const known = (COMPROMISE_SIGNALS as readonly string[]).includes(input.signal)
  const personTriggered =
    input.signal === 'deviceReportsItsOwnKeyCopiedOrBackedUpOutsideTheProduct' ||
    input.signal === 'personReportsALostDeviceThatWasUnlocked'
  return {
    opened: known,
    signalRecorded: known,
    changesAnyKey: false,
    personTriggered: known && personTriggered,
    canBeClosedWithAReason: true,
  }
}

/** ENC-321: new writes go under a fresh key while reads keep working. */
export function freeze(): {
  newWritesUseFreshKey: true
  readsContinueWithSuspectKey: true
  recordedWithTime: true
  tagsNewKeyId: true
  liftingRestoresTheOldKeyForNewWrites: false
  personToldOnce: true
} {
  return {
    newWritesUseFreshKey: true,
    readsContinueWithSuspectKey: true,
    recordedWithTime: true,
    tagsNewKeyId: true,
    liftingRestoresTheOldKeyForNewWrites: false,
    personToldOnce: true,
  }
}

/** ENC-322: re-keying runs in batches, resumes after a crash and reports progress. */
export function rekey(input: { recordsDone: number; recordsLeft: number }): {
  batchSize: number
  commitsEachBatch: true
  resumable: true
  progressAtMostOncePerMinute: true
  recordsDone: number
  recordsLeft: number
  complete: boolean
} {
  return {
    batchSize: REKEY_BATCH_SIZE,
    commitsEachBatch: true,
    resumable: true,
    progressAtMostOncePerMinute: true,
    recordsDone: input.recordsDone,
    recordsLeft: input.recordsLeft,
    complete: input.recordsLeft === 0,
  }
}

/** ENC-323: what a re-key cannot undo. */
export function cannotUndo(): {
  oldKeyReadEverythingBefore: true
  cannotProveWhatWasRead: true
  outsideCopiesStayReadable: true
  statedBesideTheResponseSteps: true
  residualRecordsNamedInTheReport: true
} {
  return {
    oldKeyReadEverythingBefore: true,
    cannotProveWhatWasRead: true,
    outsideCopiesStayReadable: true,
    statedBesideTheResponseSteps: true,
    residualRecordsNamedInTheReport: true,
  }
}

/** ENC-324: a suspect device is marked, keeps working, and can be removed. */
export function deviceUnderAssessment(): {
  marked: true
  canWrap: false
  canApproveNewDevices: false
  canReadAndWrite: true
  removalOfferedNextToTheMark: true
  reenrollNeedsAnotherDeviceOrRecoveryKey: true
} {
  return {
    marked: true,
    canWrap: false,
    canApproveNewDevices: false,
    canReadAndWrite: true,
    removalOfferedNextToTheMark: true,
    reenrollNeedsAnotherDeviceOrRecoveryKey: true,
  }
}

/** ENC-325: who is told and who decides, per scope. */
export function notice(input: { scope: 'personal' | 'workspace'; custodians: number }): {
  reaches: 'ownerOnly' | 'everyCustodianAndOwner'
  notices: number
  namesSignalKindInPlainWords: true
  namesDeviceFingerprint: false
  decisionNeedsStepUp: true
  custodianCanRefuse: boolean
} {
  return {
    reaches: input.scope === 'personal' ? 'ownerOnly' : 'everyCustodianAndOwner',
    notices: input.scope === 'personal' ? 1 : input.custodians,
    namesSignalKindInPlainWords: true,
    namesDeviceFingerprint: false,
    decisionNeedsStepUp: true,
    custodianCanRefuse: input.scope === 'workspace',
  }
}

/** ENC-326: one custodian's copy is exposed, so the epoch moves and the rest keep their wraps. */
export function custodianSuspect(): {
  usesTheRemovalPath: true
  newEpoch: true
  otherCustodianWrapsUnchanged: true
  removedDeviceMarked: true
  contentBeforeRotationStaysReadableToThem: true
  rekeyReportsResiduals: true
} {
  return {
    usesTheRemovalPath: true,
    newEpoch: true,
    otherCustodianWrapsUnchanged: true,
    removedDeviceMarked: true,
    contentBeforeRotationStaysReadableToThem: true,
    rekeyReportsResiduals: true,
  }
}

/** ENC-327: an exposed recovery key gets a new split and the old shares retire. */
export function recoveryKeyExposed(input: { custodiansAvailable: number; threshold: number }): {
  newSplit: true
  oldSharesRetired: true
  oldShareRefused: boolean
  escrowOff: boolean
  rotatesTheWorkspaceKey: false
  noticeSeparatesTheTwoFacts: true
} {
  const short = input.custodiansAvailable < input.threshold
  return {
    newSplit: true,
    oldSharesRetired: true,
    oldShareRefused: !short,
    escrowOff: short,
    rotatesTheWorkspaceKey: false,
    noticeSeparatesTheTwoFacts: true,
  }
}

/** ENC-328: the record an assessment leaves, and what it never holds. */
export function assessmentRecord(): {
  records: readonly string[]
  neverRecords: readonly string[]
  readableByOwner: true
  exportable: true
  survivesClosing: true
} {
  return {
    records: [
      'signalKind',
      'openTime',
      'closeTime',
      'decision',
      'rekeyCounts',
      'residualCount',
      'decidedBy',
    ],
    neverRecords: ['keyBytes', 'ciphertext', 'recordTitles', 'supportCaseContents'],
    readableByOwner: true,
    exportable: true,
    survivesClosing: true,
  }
}
