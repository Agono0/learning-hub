import { describe, expect, it } from 'vitest'
import {
  BUDGET_MS_PER_500,
  INTEGRITY_BATCH_RECORDS,
  INTEGRITY_INTERVAL_DAYS,
  INTEGRITY_LIMITS,
  QUARANTINE_DAYS,
  RETURN_CHECK_AFTER_DAYS,
  SLOW_PASS_FACTOR,
  chainGap,
  checkCost,
  checkCoverage,
  checkOnReturn,
  checkSchedule,
  damageReport,
  integrityLimits,
  repair,
  runNow,
  sharedDamage,
} from '../src/private-vault'

describe('integrity limits', () => {
  it('states the six things a passing check cannot prove', () => {
    expect(integrityLimits()).toEqual(INTEGRITY_LIMITS)
    expect(INTEGRITY_LIMITS.length).toBe(6)
    expect(INTEGRITY_LIMITS).toContain('itCannotRunWhileTheVaultIsLocked')
  })

  it('returns the same list on every call', () => {
    expect(integrityLimits()).toBe(INTEGRITY_LIMITS)
  })
})

describe('checkCoverage', () => {
  it('verifies the tag, the position and the chain without decrypting', () => {
    const coverage = checkCoverage()
    expect(coverage.verifiesTheTag).toBe(true)
    expect(coverage.verifiesPositionInTheIndex).toBe(true)
    expect(coverage.verifiesTheVersionChain).toBe(true)
    expect(coverage.decryptsBodies).toBe(false)
    expect(coverage.coversKeptVersions).toBe(true)
  })

  it('leaves the queue out and quarantines instead of deleting', () => {
    const coverage = checkCoverage()
    expect(coverage.coversTheWriteQueue).toBe(false)
    expect(coverage.quarantinesInPlace).toBe(true)
    expect(coverage.silentlyDeletes).toBe(false)
  })
})

describe('checkSchedule', () => {
  it('runs weekly in batches of five hundred', () => {
    const schedule = checkSchedule({ saveInFlight: false, backgrounded: false })
    expect(INTEGRITY_INTERVAL_DAYS).toBe(7)
    expect(INTEGRITY_BATCH_RECORDS).toBe(500)
    expect(schedule.intervalDays).toBe(7)
    expect(schedule.batchRecords).toBe(500)
    expect(schedule.runs).toBe(true)
  })

  it('stands down mid write and in the background and resumes later', () => {
    expect(checkSchedule({ saveInFlight: true, backgrounded: false }).runs).toBe(false)
    expect(checkSchedule({ saveInFlight: false, backgrounded: true }).runs).toBe(false)
    expect(checkSchedule({ saveInFlight: true, backgrounded: true }).resumesFromItsLastRecord).toBe(
      true,
    )
    expect(checkSchedule({ saveInFlight: true, backgrounded: true }).yieldsBetweenBatches).toBe(
      true,
    )
  })

  it('also runs after a crash, a resync or a storage error, per device', () => {
    const schedule = checkSchedule({ saveInFlight: false, backgrounded: false })
    expect(schedule.alsoRunsAfterCrashResyncOrStorageError).toBe(true)
    expect(schedule.perDevice).toBe(true)
    expect(schedule.recordsItsDuration).toBe(true)
  })
})

describe('repair', () => {
  it('prefers a kept version that authenticates', () => {
    const fixed = repair({
      keptVersionAuthenticates: true,
      serviceCopyAuthenticates: true,
      underLegalHold: false,
    })
    expect(fixed.source).toBe('keptVersion')
    expect(fixed.offersDeleteOnly).toBe(false)
  })

  it('falls back to the service copy', () => {
    const fixed = repair({
      keptVersionAuthenticates: false,
      serviceCopyAuthenticates: true,
      underLegalHold: false,
    })
    expect(fixed.source).toBe('service')
  })

  it('offers deletion only when nothing authenticates, and never deletes by itself', () => {
    const nothing = repair({
      keptVersionAuthenticates: false,
      serviceCopyAuthenticates: false,
      underLegalHold: false,
    })
    expect(nothing.source).toBeNull()
    expect(nothing.offersDeleteOnly).toBe(true)
    expect(nothing.deletesWithoutAChoice).toBe(false)
  })

  it('keeps the bad bytes for thirty days and never merges ciphertext', () => {
    const fixed = repair({
      keptVersionAuthenticates: true,
      serviceCopyAuthenticates: false,
      underLegalHold: true,
    })
    expect(QUARANTINE_DAYS).toBe(30)
    expect(fixed.quarantineDays).toBe(30)
    expect(fixed.mergesTwoVersions).toBe(false)
    expect(fixed.writesALocalHistoryLine).toBe(true)
    expect(fixed.allowedUnderLegalHold).toBe(true)
  })
})

describe('damageReport', () => {
  it('reports per item with a single summary', () => {
    const report = damageReport({ damaged: 3 })
    expect(report.showsTheStateInTheList).toBe(true)
    expect(report.oneSummaryPerCheck).toBe(true)
    expect(report.offersItemIdsForSupport).toBe(true)
  })

  it('says nothing at all when nothing was found', () => {
    const clean = damageReport({ damaged: 0 })
    expect(clean.noticeWhenNothingFound).toBe(false)
    expect(clean.showsTheStateInTheList).toBe(false)
    expect(clean.offersItemIdsForSupport).toBe(false)
  })

  it('never says corrupt or fatal and never blames the vault', () => {
    const report = damageReport({ damaged: 1 })
    expect(report.saysCorruptOrFatal).toBe(false)
    expect(report.blamesTheWholeVault).toBe(false)
    expect(report.clearsWhenRepaired).toBe(true)
  })
})

describe('sharedDamage', () => {
  it('repairs from the service without another persons approval', () => {
    const shared = sharedDamage({ serviceCopyAuthenticates: true })
    expect(shared.repairsFromTheService).toBe(true)
    expect(shared.needsAnotherPersonsApproval).toBe(false)
    expect(shared.marksDamagedForEveryone).toBe(false)
  })

  it('marks it damaged for everyone when the service copy is bad too', () => {
    const shared = sharedDamage({ serviceCopyAuthenticates: false })
    expect(shared.marksDamagedForEveryone).toBe(true)
    expect(shared.historyNamesWhoRepaired).toBe(true)
    expect(shared.editableWhileDamaged).toBe(false)
    expect(shared.changesLabelOrAccess).toBe(false)
  })
})

describe('chainGap', () => {
  it('reports a version that is in the chain but missing from the store', () => {
    const gap = chainGap({ inChainButMissing: true, droppedByPolicy: false })
    expect(gap.reportedAsMissing).toBe(true)
    expect(gap.reportedAsDropped).toBe(false)
  })

  it('does not report a version dropped by policy', () => {
    const dropped = chainGap({ inChainButMissing: true, droppedByPolicy: true })
    expect(dropped.reportedAsMissing).toBe(false)
    expect(dropped.reportedAsDropped).toBe(true)
  })

  it('marks later numbers unverifiable and never blocks the current version', () => {
    const gap = chainGap({ inChainButMissing: true, droppedByPolicy: false })
    expect(gap.numbersAfterABreak).toBe('unverifiable')
    expect(gap.recordsARestoredNumber).toBe(true)
    expect(gap.permanentGapStopsReReporting).toBe(true)
    expect(gap.blocksReadingTheCurrentVersion).toBe(false)
  })
})

describe('checkCost', () => {
  it('estimates a second per five hundred records', () => {
    const cost = checkCost({
      records: 10_000,
      measuredMs: 20_000,
      lowPower: false,
      throttling: false,
    })
    expect(BUDGET_MS_PER_500).toBe(1000)
    expect(cost.estimatedMs).toBe(20_000)
    expect(cost.budgetMsPer500).toBe(1000)
  })

  it('defers in low power and never runs while the device throttles', () => {
    expect(
      checkCost({ records: 500, measuredMs: 100, lowPower: true, throttling: false })
        .deferredInLowPower,
    ).toBe(true)
    expect(
      checkCost({ records: 500, measuredMs: 100, lowPower: false, throttling: true })
        .runsWhileThrottling,
    ).toBe(false)
  })

  it('treats a pass over three times the estimate as a defect', () => {
    const slow = checkCost({
      records: 1000,
      measuredMs: 3 * 2000 + 1,
      lowPower: false,
      throttling: false,
    })
    expect(SLOW_PASS_FACTOR).toBe(3)
    expect(slow.slowPassIsADefect).toBe(true)
    expect(
      checkCost({ records: 1000, measuredMs: 2000, lowPower: false, throttling: false })
        .slowPassIsADefect,
    ).toBe(false)
  })
})

describe('runNow', () => {
  it('needs an unlocked vault and runs the same check', () => {
    expect(runNow({ unlocked: false, stopped: false }).available).toBe(false)
    const running = runNow({ unlocked: true, stopped: false })
    expect(running.available).toBe(true)
    expect(running.sameBatchingAsTheSchedule).toBe(true)
    expect(running.statesTheExpectedDuration).toBe(true)
    expect(running.needsTheItemKeys).toBe(true)
  })

  it('can be stopped and keeps the resume position', () => {
    const stopped = runNow({ unlocked: true, stopped: true })
    expect(stopped.stoppable).toBe(true)
    expect(stopped.keepsTheResumePosition).toBe(true)
    expect(stopped.showsTheResultOnTheSameScreen).toBe(true)
  })
})

describe('checkOnReturn', () => {
  it('checks local records first after a week away', () => {
    expect(RETURN_CHECK_AFTER_DAYS).toBe(7)
    expect(checkOnReturn({ daysOffline: 6 }).checksLocalRecordsFirst).toBe(false)
    const back = checkOnReturn({ daysOffline: 7 })
    expect(back.checksLocalRecordsFirst).toBe(true)
    expect(back.limitedToRecordsTheDeviceHolds).toBe(true)
  })

  it('never overwrites a damaged record with a service copy until the person chooses', () => {
    const back = checkOnReturn({ daysOffline: 30 })
    expect(back.doesNotOverwriteWithAServiceCopyUntilChosen).toBe(true)
    expect(back.countsTowardTheWeeklySchedule).toBe(true)
    expect(back.appearsInTheCatchUpSummary).toBe(true)
    expect(back.runsAfterMetadataWhenVeryLongAbsence).toBe(true)
  })
})
