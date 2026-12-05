/**
 * Which times the vault trusts (spec 27.32, ENC-310..319).
 *
 * Anything that expires is decided by the service time returned with the same
 * response. A device time is a label, kept as a claim, and a wrong one changes
 * a label and nothing else. Versions are ordered by a per-device counter and
 * the device id, never by timestamps. Nothing here reads a clock: callers
 * supply both times and the counter.
 */

export const SKEW_WARN_MS = 5 * 60 * 1000
export const WRITE_BLOCK_MS = 24 * 60 * 60 * 1000
export const EXPIRY_SKEW_SECONDS = 60
export const JUMP_BACK_MS = 10 * 60 * 1000
export const JUMP_FORWARD_MS = 60 * 60 * 1000
export const UNRELIABLE_AFTER_DAYS = 3

export const CLOCK_LIMITS = [
  'aDeviceTimeIsAClaimAndCannotBeProven',
  'serviceTimeProvesReceiptAndNotWhenItHappened',
  'aManualTimeEditChangesTheLabelAndNotTheHistory',
  'theSkewLimitReducesOrderingDamageAndDoesNotPreventIt',
  'nothingHereProtectsAgainstAServiceThatReportsAFalseTime',
] as const

export function clockLimits(): readonly string[] {
  return CLOCK_LIMITS
}

/** ENC-310: expiry follows the service time and a device clock is only a label. */
export function clockTrust(input: { deviceUtc: number; serviceUtc: number }): {
  expiryUsesServiceTime: true
  deviceTimesAreLabels: true
  skewMs: number
  warnsAboutSkew: boolean
  blocksNewWrites: boolean
  readsAndEditsContinue: true
} {
  const skewMs = Math.abs(input.deviceUtc - input.serviceUtc)
  return {
    expiryUsesServiceTime: true,
    deviceTimesAreLabels: true,
    skewMs,
    warnsAboutSkew: skewMs > SKEW_WARN_MS,
    blocksNewWrites: skewMs > WRITE_BLOCK_MS,
    readsAndEditsContinue: true,
  }
}

/** ENC-311: an envelope time is authenticated and still only a claim. */
export function envelopeTime(input: { envelopeUtc: number; serviceUtc: number }): {
  insideAuthenticatedPayload: true
  usedForExpiry: false
  usedForConflicts: false
  shownAsWrittenAt: true
  unverified: boolean
} {
  return {
    insideAuthenticatedPayload: true,
    usedForExpiry: false,
    usedForConflicts: false,
    shownAsWrittenAt: true,
    unverified: input.envelopeUtc - input.serviceUtc > WRITE_BLOCK_MS,
  }
}

/** ENC-312: a sixty second allowance on either side, and a refusal that names the side. */
export function expiryWindow(input: {
  expiresAtUtc: number
  startsAtUtc: number
  nowUtc: number
}): {
  allowed: boolean
  side: 'expired' | 'notYetValid' | null
  allowanceSeconds: number
  widenedByClientClock: false
} {
  const allowanceMs = EXPIRY_SKEW_SECONDS * 1000
  const expired = input.nowUtc > input.expiresAtUtc + allowanceMs
  const early = input.nowUtc < input.startsAtUtc - allowanceMs
  return {
    allowed: !expired && !early,
    side: expired ? 'expired' : early ? 'notYetValid' : null,
    allowanceSeconds: EXPIRY_SKEW_SECONDS,
    widenedByClientClock: false,
  }
}

/** ENC-313: versions are ordered by device id and counter, not by a timestamp. */
export function versionOrder(input: {
  deviceId: string
  counter: number
  previousCounter: number
}): {
  identifiedByDeviceAndCounter: true
  orderedByReceiptThenCounter: true
  historyUsesVersionOrder: true
  displayedTimeIsALabel: true
  counterWentBackwards: boolean
} {
  return {
    identifiedByDeviceAndCounter: true,
    orderedByReceiptThenCounter: true,
    historyUsesVersionOrder: true,
    displayedTimeIsALabel: true,
    counterWentBackwards: input.counter <= input.previousCounter,
  }
}

/** ENC-314: a jump is detected, marked, and blocks nothing on its own. */
export function clockJump(input: { previousStartUtc: number; nowStartUtc: number }): {
  jump: boolean
  direction: 'back' | 'forward' | null
  marker: { fromUtc: number; toUtc: number } | null
  marksNewRecordsTimeSuspect: boolean
  blocksWrites: false
} {
  const delta = input.nowStartUtc - input.previousStartUtc
  const back = delta < -JUMP_BACK_MS
  const forward = delta > JUMP_FORWARD_MS
  const jump = back || forward
  return {
    jump,
    direction: back ? 'back' : forward ? 'forward' : null,
    marker: jump ? { fromUtc: input.previousStartUtc, toUtc: input.nowStartUtc } : null,
    marksNewRecordsTimeSuspect: jump,
    blocksWrites: false,
  }
}

/** ENC-315: a conflict is settled by version order and content, never by time. */
export function conflict(input: { versionOrderAvailable: boolean }): {
  resolvedByVersionOrder: true
  usesTime: false
  importTreatedAsOlder: boolean
  mergeVersionNamesBothParents: true
  marksTimesSuspectWhenEitherJumped: true
} {
  return {
    resolvedByVersionOrder: true,
    usesTime: false,
    importTreatedAsOlder: !input.versionOrderAvailable,
    mergeVersionNamesBothParents: true,
    marksTimesSuspectWhenEitherJumped: true,
  }
}

/** ENC-316: an audit event keeps the two times apart and sorts by the service one. */
export function auditTime(input: { occurredAtUtc: number; reportedAtUtc: number }): {
  authoritative: 'occurredAt'
  reportedKeptAsReported: true
  showsDifference: boolean
  sortsByOccurredAt: true
  exportCarriesBoth: true
} {
  return {
    authoritative: 'occurredAt',
    reportedKeptAsReported: true,
    showsDifference: Math.abs(input.occurredAtUtc - input.reportedAtUtc) > SKEW_WARN_MS,
    sortsByOccurredAt: true,
    exportCarriesBoth: true,
  }
}

/** ENC-317: the service records the skew, refuses beyond the limit and rewrites nothing. */
export function serviceSkew(input: { skewMs: number; daysOverWarnLimit: number }): {
  storesSkewPerDevice: true
  refusesBeyondLimit: boolean
  rewritesDeviceTime: false
  marksDeviceUnreliable: boolean
  revokesTheDevice: false
} {
  return {
    storesSkewPerDevice: true,
    refusesBeyondLimit: Math.abs(input.skewMs) > WRITE_BLOCK_MS,
    rewritesDeviceTime: false,
    marksDeviceUnreliable: input.daysOverWarnLimit >= UNRELIABLE_AFTER_DAYS,
    revokesTheDevice: false,
  }
}

/** ENC-318: times render in the person's zone, with the origin available on demand. */
export function showTime(input: {
  timezone: string
  fromDeviceClock: boolean
  relativeToServiceTime: number
}): {
  rendersInPersonsZone: string
  keepsUtc: true
  relativeMs: number
  relativeUsesServiceTime: true
  originAvailableOnDemand: true
  origin: 'device' | 'service'
  numeralsFollowInterfaceSetting: true
} {
  return {
    rendersInPersonsZone: input.timezone,
    keepsUtc: true,
    relativeMs: input.relativeToServiceTime,
    relativeUsesServiceTime: true,
    originAvailableOnDemand: true,
    origin: input.fromDeviceClock ? 'device' : 'service',
    numeralsFollowInterfaceSetting: true,
  }
}
