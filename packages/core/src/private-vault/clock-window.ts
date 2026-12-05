/**
 * When the clock is wrong (spec 27.69, ENC-680..689).
 *
 * A key's validity window is checked against the local clock and the reference
 * time from the last sync, and a disagreement is reported rather than failing
 * silently. Reading needs no window, signing does, and ordering between devices
 * uses the sequence number so a clock difference never reorders edits. These
 * functions take the offsets and windows as input.
 */

export const CLOCK_LIMITS = [
  'cannotProveWhenAChangeWasMade',
  'cannotDetectADeviceWhoseClockIsWrongByLessThanFiveMinutes',
  'cannotStopAPersonWithControlOfTheirDeviceFromSettingAnyClock',
  'cannotKeepAnOfflineDeviceInStep',
  'cannotVerifyAKeyWindowForADeviceThatNeverReachedTheReference',
  'cannotProtectAgainstAReferenceThatIsItselfWrong',
] as const

export const SILENT_OFFSET_MINUTES = 5
export const OFFLINE_WINDOW_DAYS = 30
export const GRACE_WINDOW_HOURS = 24

export function clockLimits(): readonly string[] {
  return CLOCK_LIMITS
}

/** ENC-680: the offset, applied or reported. */
export function clockOffset(input: { offsetMinutes: number }): {
  appliedSilently: boolean
  bannerShown: boolean
  offsetMinutes: number
  windowMinutes: number
  storedPerDevice: boolean
  synced: false
  message: 'applied' | 'banner'
} {
  const within = Math.abs(input.offsetMinutes) < SILENT_OFFSET_MINUTES
  return {
    appliedSilently: within,
    bannerShown: !within,
    offsetMinutes: input.offsetMinutes,
    windowMinutes: SILENT_OFFSET_MINUTES,
    storedPerDevice: true,
    synced: false,
    message: within ? 'applied' : 'banner',
  }
}

/** ENC-681: far ahead, refused for signing and allowed for reading. */
export function clockAhead(input: { offsetMinutes: number }): {
  canRead: true
  canSign: boolean
  canPush: boolean
  namesTheDirection: boolean
  offersATimeSettingsShortcut: true
} {
  const blocked = input.offsetMinutes > SILENT_OFFSET_MINUTES
  return {
    canRead: true,
    canSign: !blocked,
    canPush: !blocked,
    namesTheDirection: blocked,
    offersATimeSettingsShortcut: true,
  }
}

/** ENC-682: far behind, checked before expiry is reported. */
export function clockBehind(input: { offsetMinutes: number; hoursUntilExpiry: number }): {
  canRead: true
  canSign: boolean
  checksTheOffsetBeforeReportingExpiry: true
  expiresAfterTheOffset: boolean
  correctsBeyondTheWindowSilently: false
  reordersSync: false
} {
  const behind = input.offsetMinutes < -SILENT_OFFSET_MINUTES
  const effective = input.hoursUntilExpiry + Math.abs(input.offsetMinutes) / 60
  return {
    canRead: true,
    canSign: !behind,
    checksTheOffsetBeforeReportingExpiry: true,
    expiresAfterTheOffset: effective <= 0,
    correctsBeyondTheWindowSilently: false,
    reordersSync: false,
  }
}

/** ENC-683: an offline device reads, and cannot unwrap a new key. */
export function offlineWindow(input: { daysSinceTheWindowExpired: number }): {
  decryptsLocalItems: true
  unwrapsANewItemKey: false
  showsWaitingForAConnection: true
  extendsItsOwnWindow: false
  needsAFullUnlock: boolean
} {
  return {
    decryptsLocalItems: true,
    unwrapsANewItemKey: false,
    showsWaitingForAConnection: true,
    extendsItsOwnWindow: false,
    needsAFullUnlock: input.daysSinceTheWindowExpired > OFFLINE_WINDOW_DAYS,
  }
}

/** ENC-684: a backwards clock revives nothing. */
export function backwardsClock(input: { monotonicCounterWentBackwards: boolean }): {
  keepsAMonotonicCounter: true
  revivesAnExpiredWindow: false
  revivesADestroyedKey: false
  shortensALock: false
  treatsTheDeviceAsHavingNoCounter: boolean
  needsASyncBeforeSigning: boolean
} {
  return {
    keepsAMonotonicCounter: true,
    revivesAnExpiredWindow: false,
    revivesADestroyedKey: false,
    shortensALock: false,
    treatsTheDeviceAsHavingNoCounter: input.monotonicCounterWentBackwards,
    needsASyncBeforeSigning: input.monotonicCounterWentBackwards,
  }
}

/** ENC-685: ordering uses the sequence number, not the clock. */
export function twoDisagreeingClocks(input: { localSequence: number; remoteSequence: number }): {
  ordersBySequence: true
  breaksTiesByDeviceId: true
  showsTheReferenceTime: true
  remoteWins: boolean
  losingChangeKeptInHistory: true
  unsyncedLocalTimeMayBeWrong: true
} {
  return {
    ordersBySequence: true,
    breaksTiesByDeviceId: true,
    showsTheReferenceTime: true,
    remoteWins: input.remoteSequence > input.localSequence,
    losingChangeKeptInHistory: true,
    unsyncedLocalTimeMayBeWrong: true,
  }
}

/** ENC-686: the time is inside the signed payload. */
export function signedTime(input: { timeEdited: boolean }): {
  payloadIncludesTimeSequenceAndItemId: true
  verificationFailsOnAnEdit: boolean
  message: 'integrity' | 'ok'
  clockMessage: false
  verificationRunsBeforeAnyMerge: true
  keepsTheOriginalSignedTime: true
} {
  return {
    payloadIncludesTimeSequenceAndItemId: true,
    verificationFailsOnAnEdit: input.timeEdited,
    message: input.timeEdited ? 'integrity' : 'ok',
    clockMessage: false,
    verificationRunsBeforeAnyMerge: true,
    keepsTheOriginalSignedTime: true,
  }
}

/** ENC-687: a zone change is not a clock error. */
export function timeZoneChange(input: { zoneShiftHours: number; clockAlsoMoved: boolean }): {
  comparesAbsoluteTime: true
  bannerShown: boolean
  updatesTheDisplay: true
  recordsTheZoneName: true
  storesItemTimesInAbsoluteTime: true
} {
  return {
    comparesAbsoluteTime: true,
    bannerShown: input.clockAlsoMoved,
    updatesTheDisplay: true,
    recordsTheZoneName: true,
    storesItemTimesInAbsoluteTime: true,
  }
}

/** ENC-688: no clock, so a bounded grace window and no signing. */
export function noClock(input: { hoursSinceFirstLaunch: number }): {
  graceHours: number
  canDecryptWithAPastedKey: true
  canSign: false
  canPush: false
  syncEndsTheGrace: true
  asksForAConnection: boolean
} {
  return {
    graceHours: GRACE_WINDOW_HOURS,
    canDecryptWithAPastedKey: true,
    canSign: false,
    canPush: false,
    syncEndsTheGrace: true,
    asksForAConnection: input.hoursSinceFirstLaunch >= GRACE_WINDOW_HOURS,
  }
}
