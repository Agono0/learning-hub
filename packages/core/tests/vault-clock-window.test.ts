import { describe, expect, it } from 'vitest'
import {
  GRACE_WINDOW_HOURS,
  OFFLINE_WINDOW_DAYS,
  SILENT_OFFSET_MINUTES,
  backwardsClock,
  clockAhead,
  clockBehind,
  clockOffset,
  noClock,
  offlineWindow,
  signedTime,
  timeZoneChange,
  twoDisagreeingClocks,
} from '../src/private-vault'
// The barrel names these from another module that shares the name; this file tests this module's.
import { CLOCK_LIMITS, clockLimits } from '../src/private-vault/clock-window'

describe('clock limits', () => {
  it('states the six things a correct clock cannot promise', () => {
    expect(clockLimits()).toEqual(CLOCK_LIMITS)
    expect(CLOCK_LIMITS.length).toBe(6)
    expect(CLOCK_LIMITS).toContain('cannotProveWhenAChangeWasMade')
  })

  it('returns the same list on every call', () => {
    expect(clockLimits()).toBe(CLOCK_LIMITS)
  })
})

describe('clockOffset', () => {
  it('applies an offset under five minutes silently', () => {
    const small = clockOffset({ offsetMinutes: 4 })
    expect(SILENT_OFFSET_MINUTES).toBe(5)
    expect(small.appliedSilently).toBe(true)
    expect(small.bannerShown).toBe(false)
    expect(small.message).toBe('applied')
  })

  it('shows a banner over five minutes and keeps the offset per device', () => {
    const large = clockOffset({ offsetMinutes: 12 })
    expect(large.appliedSilently).toBe(false)
    expect(large.bannerShown).toBe(true)
    expect(large.storedPerDevice).toBe(true)
    expect(large.synced).toBe(false)
  })
})

describe('clockAhead', () => {
  it('still reads and refuses to sign while far ahead', () => {
    const ahead = clockAhead({ offsetMinutes: 1440 })
    expect(ahead.canRead).toBe(true)
    expect(ahead.canSign).toBe(false)
    expect(ahead.canPush).toBe(false)
    expect(ahead.namesTheDirection).toBe(true)
  })

  it('signs normally within the window and offers the settings shortcut', () => {
    const fine = clockAhead({ offsetMinutes: 1 })
    expect(fine.canSign).toBe(true)
    expect(fine.canPush).toBe(true)
    expect(fine.namesTheDirection).toBe(false)
    expect(fine.offersATimeSettingsShortcut).toBe(true)
  })
})

describe('clockBehind', () => {
  it('checks the offset before reporting an expiry', () => {
    const behind = clockBehind({ offsetMinutes: -60, hoursUntilExpiry: 2 })
    expect(behind.checksTheOffsetBeforeReportingExpiry).toBe(true)
    expect(behind.expiresAfterTheOffset).toBe(false)
    expect(behind.canRead).toBe(true)
    expect(behind.canSign).toBe(false)
  })

  it('never corrects beyond the window silently and never reorders sync', () => {
    const behind = clockBehind({ offsetMinutes: -600, hoursUntilExpiry: 1 })
    expect(behind.correctsBeyondTheWindowSilently).toBe(false)
    expect(behind.reordersSync).toBe(false)
    expect(clockBehind({ offsetMinutes: 0, hoursUntilExpiry: -1 }).expiresAfterTheOffset).toBe(true)
  })
})

describe('offlineWindow', () => {
  it('keeps reading and cannot unwrap a new key', () => {
    const offline = offlineWindow({ daysSinceTheWindowExpired: 3 })
    expect(offline.decryptsLocalItems).toBe(true)
    expect(offline.unwrapsANewItemKey).toBe(false)
    expect(offline.showsWaitingForAConnection).toBe(true)
    expect(offline.extendsItsOwnWindow).toBe(false)
  })

  it('needs a full unlock past thirty days', () => {
    expect(OFFLINE_WINDOW_DAYS).toBe(30)
    expect(offlineWindow({ daysSinceTheWindowExpired: 31 }).needsAFullUnlock).toBe(true)
    expect(offlineWindow({ daysSinceTheWindowExpired: 10 }).needsAFullUnlock).toBe(false)
  })
})

describe('backwardsClock', () => {
  it('revives nothing that expired', () => {
    const backwards = backwardsClock({ monotonicCounterWentBackwards: false })
    expect(backwards.revivesAnExpiredWindow).toBe(false)
    expect(backwards.revivesADestroyedKey).toBe(false)
    expect(backwards.shortensALock).toBe(false)
    expect(backwards.keepsAMonotonicCounter).toBe(true)
  })

  it('treats a counter that went backwards as no counter and needs a sync', () => {
    const restarted = backwardsClock({ monotonicCounterWentBackwards: true })
    expect(restarted.treatsTheDeviceAsHavingNoCounter).toBe(true)
    expect(restarted.needsASyncBeforeSigning).toBe(true)
  })
})

describe('twoDisagreeingClocks', () => {
  it('orders by sequence number and keeps the losing change', () => {
    const ordered = twoDisagreeingClocks({ localSequence: 4, remoteSequence: 7 })
    expect(ordered.ordersBySequence).toBe(true)
    expect(ordered.remoteWins).toBe(true)
    expect(ordered.losingChangeKeptInHistory).toBe(true)
    expect(ordered.breaksTiesByDeviceId).toBe(true)
  })

  it('shows the reference time and admits an unsynced local time may be wrong', () => {
    const local = twoDisagreeingClocks({ localSequence: 9, remoteSequence: 2 })
    expect(local.remoteWins).toBe(false)
    expect(local.showsTheReferenceTime).toBe(true)
    expect(local.unsyncedLocalTimeMayBeWrong).toBe(true)
  })
})

describe('signedTime', () => {
  it('fails verification on an edited time with the integrity message', () => {
    const edited = signedTime({ timeEdited: true })
    expect(edited.verificationFailsOnAnEdit).toBe(true)
    expect(edited.message).toBe('integrity')
    expect(edited.clockMessage).toBe(false)
    expect(edited.verificationRunsBeforeAnyMerge).toBe(true)
  })

  it('keeps the original signed time and accepts an unedited payload', () => {
    const fine = signedTime({ timeEdited: false })
    expect(fine.verificationFailsOnAnEdit).toBe(false)
    expect(fine.message).toBe('ok')
    expect(fine.keepsTheOriginalSignedTime).toBe(true)
    expect(fine.payloadIncludesTimeSequenceAndItemId).toBe(true)
  })
})

describe('timeZoneChange', () => {
  it('shows no banner for a zone change alone', () => {
    const travel = timeZoneChange({ zoneShiftHours: 4, clockAlsoMoved: false })
    expect(travel.comparesAbsoluteTime).toBe(true)
    expect(travel.bannerShown).toBe(false)
    expect(travel.updatesTheDisplay).toBe(true)
  })

  it('shows a banner when the clock itself also moved', () => {
    const manual = timeZoneChange({ zoneShiftHours: 4, clockAlsoMoved: true })
    expect(manual.bannerShown).toBe(true)
    expect(manual.recordsTheZoneName).toBe(true)
    expect(manual.storesItemTimesInAbsoluteTime).toBe(true)
  })
})

describe('noClock', () => {
  it('grants a bounded grace window and refuses to sign', () => {
    const fresh = noClock({ hoursSinceFirstLaunch: 1 })
    expect(GRACE_WINDOW_HOURS).toBe(24)
    expect(fresh.graceHours).toBe(24)
    expect(fresh.canDecryptWithAPastedKey).toBe(true)
    expect(fresh.canSign).toBe(false)
    expect(fresh.canPush).toBe(false)
    expect(fresh.syncEndsTheGrace).toBe(true)
  })

  it('asks for a connection after the grace window', () => {
    expect(noClock({ hoursSinceFirstLaunch: 24 }).asksForAConnection).toBe(true)
    expect(noClock({ hoursSinceFirstLaunch: 2 }).asksForAConnection).toBe(false)
  })
})
