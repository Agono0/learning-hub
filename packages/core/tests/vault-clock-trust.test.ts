import { describe, expect, it } from 'vitest'
import {
  CLOCK_LIMITS,
  EXPIRY_SKEW_SECONDS,
  JUMP_BACK_MS,
  JUMP_FORWARD_MS,
  SKEW_WARN_MS,
  UNRELIABLE_AFTER_DAYS,
  WRITE_BLOCK_MS,
  auditTime,
  clockJump,
  clockLimits,
  clockTrust,
  conflict,
  envelopeTime,
  expiryWindow,
  serviceSkew,
  showTime,
  versionOrder,
} from '../src/private-vault'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const T0 = 1_800_000_000_000

describe('clock limits', () => {
  it('states the five things time handling cannot establish', () => {
    expect(clockLimits()).toEqual(CLOCK_LIMITS)
    expect(CLOCK_LIMITS.length).toBe(5)
    expect(CLOCK_LIMITS).toContain('aDeviceTimeIsAClaimAndCannotBeProven')
  })

  it('returns the same list on every call', () => {
    expect(clockLimits()).toBe(CLOCK_LIMITS)
  })
})

describe('clockTrust', () => {
  it('measures the skew and stays quiet inside five minutes', () => {
    const near = clockTrust({ deviceUtc: T0 + SKEW_WARN_MS, serviceUtc: T0 })
    expect(near.skewMs).toBe(SKEW_WARN_MS)
    expect(near.warnsAboutSkew).toBe(false)
    expect(clockTrust({ deviceUtc: T0 + SKEW_WARN_MS + 1, serviceUtc: T0 }).warnsAboutSkew).toBe(
      true,
    )
  })

  it('blocks new writes beyond twenty four hours and keeps reading', () => {
    const far = clockTrust({ deviceUtc: T0 + DAY + 1, serviceUtc: T0 })
    expect(WRITE_BLOCK_MS).toBe(DAY)
    expect(far.blocksNewWrites).toBe(true)
    expect(far.readsAndEditsContinue).toBe(true)
    expect(clockTrust({ deviceUtc: T0 + DAY, serviceUtc: T0 }).blocksNewWrites).toBe(false)
  })

  it('decides expiry on the service time and treats a device time as a label', () => {
    const trust = clockTrust({ deviceUtc: T0 + 365 * DAY, serviceUtc: T0 })
    expect(trust.expiryUsesServiceTime).toBe(true)
    expect(trust.deviceTimesAreLabels).toBe(true)
  })
})

describe('envelopeTime', () => {
  it('is authenticated and still only a claim', () => {
    const time = envelopeTime({ envelopeUtc: T0, serviceUtc: T0 })
    expect(time.insideAuthenticatedPayload).toBe(true)
    expect(time.usedForExpiry).toBe(false)
    expect(time.usedForConflicts).toBe(false)
    expect(time.shownAsWrittenAt).toBe(true)
    expect(time.unverified).toBe(false)
  })

  it('shows a time more than a day ahead as unverified', () => {
    expect(envelopeTime({ envelopeUtc: T0 + DAY + 1, serviceUtc: T0 }).unverified).toBe(true)
    expect(envelopeTime({ envelopeUtc: T0 + DAY, serviceUtc: T0 }).unverified).toBe(false)
  })
})

describe('expiryWindow', () => {
  it('allows sixty seconds past expiry and refuses ninety', () => {
    expect(EXPIRY_SKEW_SECONDS).toBe(60)
    const ok = expiryWindow({ expiresAtUtc: T0, startsAtUtc: T0 - HOUR, nowUtc: T0 + 30 * SECOND })
    expect(ok.allowed).toBe(true)
    expect(ok.side).toBeNull()
    const late = expiryWindow({
      expiresAtUtc: T0,
      startsAtUtc: T0 - HOUR,
      nowUtc: T0 + 90 * SECOND,
    })
    expect(late.allowed).toBe(false)
    expect(late.side).toBe('expired')
  })

  it('refuses an item that is not valid yet and names that side', () => {
    const early = expiryWindow({
      expiresAtUtc: T0 + HOUR,
      startsAtUtc: T0,
      nowUtc: T0 - 5 * MINUTE,
    })
    expect(early.allowed).toBe(false)
    expect(early.side).toBe('notYetValid')
  })

  it('keeps the allowance a constant the client cannot widen', () => {
    const window = expiryWindow({ expiresAtUtc: T0, startsAtUtc: T0 - HOUR, nowUtc: T0 })
    expect(window.allowanceSeconds).toBe(EXPIRY_SKEW_SECONDS)
    expect(window.widenedByClientClock).toBe(false)
  })
})

describe('versionOrder', () => {
  it('orders by device and counter and shows time as a label', () => {
    const version = versionOrder({ deviceId: 'dev-1', counter: 5, previousCounter: 4 })
    expect(version.identifiedByDeviceAndCounter).toBe(true)
    expect(version.orderedByReceiptThenCounter).toBe(true)
    expect(version.historyUsesVersionOrder).toBe(true)
    expect(version.displayedTimeIsALabel).toBe(true)
    expect(version.counterWentBackwards).toBe(false)
  })

  it('treats a counter that does not advance as a corrupt chain', () => {
    expect(
      versionOrder({ deviceId: 'dev-1', counter: 4, previousCounter: 5 }).counterWentBackwards,
    ).toBe(true)
    expect(
      versionOrder({ deviceId: 'dev-1', counter: 5, previousCounter: 5 }).counterWentBackwards,
    ).toBe(true)
  })
})

describe('clockJump', () => {
  it('detects a backward jump over ten minutes and a forward jump over an hour', () => {
    expect(JUMP_BACK_MS).toBe(10 * MINUTE)
    expect(JUMP_FORWARD_MS).toBe(HOUR)
    expect(clockJump({ previousStartUtc: T0, nowStartUtc: T0 - 11 * MINUTE }).direction).toBe(
      'back',
    )
    expect(clockJump({ previousStartUtc: T0, nowStartUtc: T0 + 61 * MINUTE }).direction).toBe(
      'forward',
    )
    expect(clockJump({ previousStartUtc: T0, nowStartUtc: T0 + 5 * MINUTE }).jump).toBe(false)
  })

  it('writes a marker, marks new records suspect and blocks nothing', () => {
    const jumped = clockJump({ previousStartUtc: T0, nowStartUtc: T0 + 2 * HOUR })
    expect(jumped.marker).toEqual({ fromUtc: T0, toUtc: T0 + 2 * HOUR })
    expect(jumped.marksNewRecordsTimeSuspect).toBe(true)
    expect(jumped.blocksWrites).toBe(false)
  })

  it('has no marker when the clock did not jump', () => {
    expect(clockJump({ previousStartUtc: T0, nowStartUtc: T0 }).marker).toBeNull()
  })
})

describe('conflict', () => {
  it('resolves by version order and never by time', () => {
    const resolved = conflict({ versionOrderAvailable: true })
    expect(resolved.resolvedByVersionOrder).toBe(true)
    expect(resolved.usesTime).toBe(false)
    expect(resolved.importTreatedAsOlder).toBe(false)
    expect(resolved.mergeVersionNamesBothParents).toBe(true)
  })

  it('treats an import as the older side when there is no version order', () => {
    expect(conflict({ versionOrderAvailable: false }).importTreatedAsOlder).toBe(true)
  })

  it('marks the displayed times suspect when either side jumped', () => {
    expect(conflict({ versionOrderAvailable: true }).marksTimesSuspectWhenEitherJumped).toBe(true)
  })
})

describe('auditTime', () => {
  it('keeps the two times apart and sorts by the service one', () => {
    const event = auditTime({ occurredAtUtc: T0, reportedAtUtc: T0 })
    expect(event.authoritative).toBe('occurredAt')
    expect(event.reportedKeptAsReported).toBe(true)
    expect(event.sortsByOccurredAt).toBe(true)
    expect(event.exportCarriesBoth).toBe(true)
    expect(event.showsDifference).toBe(false)
  })

  it('shows a difference over five minutes', () => {
    expect(auditTime({ occurredAtUtc: T0, reportedAtUtc: T0 + 6 * MINUTE }).showsDifference).toBe(
      true,
    )
  })
})

describe('serviceSkew', () => {
  it('refuses beyond the limit and rewrites nothing', () => {
    expect(serviceSkew({ skewMs: DAY + 1, daysOverWarnLimit: 0 }).refusesBeyondLimit).toBe(true)
    expect(serviceSkew({ skewMs: HOUR, daysOverWarnLimit: 0 }).refusesBeyondLimit).toBe(false)
    expect(serviceSkew({ skewMs: DAY + 1, daysOverWarnLimit: 0 }).rewritesDeviceTime).toBe(false)
  })

  it('marks a device unreliable after three days over the warning limit and never revokes it', () => {
    expect(UNRELIABLE_AFTER_DAYS).toBe(3)
    expect(serviceSkew({ skewMs: 6 * MINUTE, daysOverWarnLimit: 2 }).marksDeviceUnreliable).toBe(
      false,
    )
    expect(serviceSkew({ skewMs: 6 * MINUTE, daysOverWarnLimit: 3 }).marksDeviceUnreliable).toBe(
      true,
    )
    expect(serviceSkew({ skewMs: 6 * MINUTE, daysOverWarnLimit: 3 }).revokesTheDevice).toBe(false)
  })
})

describe('showTime', () => {
  it('renders in the person zone, keeps UTC and computes the relative label from service time', () => {
    const shown = showTime({
      timezone: 'Africa/Cairo',
      fromDeviceClock: true,
      relativeToServiceTime: 2 * HOUR,
    })
    expect(shown.rendersInPersonsZone).toBe('Africa/Cairo')
    expect(shown.keepsUtc).toBe(true)
    expect(shown.relativeMs).toBe(2 * HOUR)
    expect(shown.relativeUsesServiceTime).toBe(true)
    expect(shown.origin).toBe('device')
    expect(shown.numeralsFollowInterfaceSetting).toBe(true)
  })

  it('keeps the origin of the time available on demand', () => {
    const shown = showTime({ timezone: 'UTC', fromDeviceClock: false, relativeToServiceTime: 0 })
    expect(shown.origin).toBe('service')
    expect(shown.originAvailableOnDemand).toBe(true)
  })
})
