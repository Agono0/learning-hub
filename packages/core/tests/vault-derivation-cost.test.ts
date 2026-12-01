import { describe, expect, it } from 'vitest'
import {
  BULK_REWRITE_RECORD_DAYS,
  DERIVATION_COST_LIMITS,
  MIN_SALT_BYTES,
  RECOVERY_PATH_MINUTES,
  SUPPORTED_ALGORITHMS,
  accelerator,
  bulkRewrite,
  derivationCostLimits,
  droppedAlgorithm,
  oldDevice,
  raisedDefault,
  recordedParameters,
  rewriteOneItem,
  salt,
  workspaceMinimumCost,
} from '../src/private-vault'

describe('derivation cost limits', () => {
  it('states the six things a raised cost cannot promise', () => {
    expect(derivationCostLimits()).toEqual(DERIVATION_COST_LIMITS)
    expect(DERIVATION_COST_LIMITS.length).toBe(6)
    expect(SUPPORTED_ALGORITHMS).toContain('pbkdf2-sha256')
    expect(MIN_SALT_BYTES).toBe(16)
  })
})

describe('recordedParameters', () => {
  it('opens an old item after the default rises', () => {
    const old = recordedParameters({ algorithm: 'pbkdf2-sha256', writtenIterations: 100000 })
    expect(old.supported).toBe(true)
    expect(old.readerUsesTheRecordedCount).toBe(true)
    expect(old.parametersInsideAuthenticatedData).toBe(true)
    expect(old.oldItemOpensAfterTheDefaultRises).toBe(true)
    expect(old.unknownAlgorithmIsNamedNotGuessed).toBe(false)
  })

  it('names an unknown algorithm instead of guessing', () => {
    const unknown = recordedParameters({ algorithm: 'md5-legacy', writtenIterations: 1000 })
    expect(unknown.supported).toBe(false)
    expect(unknown.unknownAlgorithmIsNamedNotGuessed).toBe(true)
  })
})

describe('raisedDefault', () => {
  it('applies to new writes only and touches nothing existing', () => {
    const raised = raisedDefault({ buildDefault: 600000, itemCount: 40 })
    expect(raised.isABuildConstant).toBe(true)
    expect(raised.appliesToNewWritesOnly).toBe(true)
    expect(raised.touchesExistingItems).toBe(false)
    expect(raised.queuesARewrite).toBe(false)
    expect(raised.statesTheDefaultAndItsDate).toBe(true)
    expect(raised.announcedInTheReleaseNotes).toBe(true)
  })
})

describe('rewriteOneItem', () => {
  it('needs an unlocked vault and states the time cost first', () => {
    const locked = rewriteOneItem({ vaultUnlocked: false, underAHold: false })
    expect(locked.allowed).toBe(false)
    expect(locked.needsTheItemKeyInMemory).toBe(true)
    const ok = rewriteOneItem({ vaultUnlocked: true, underAHold: false })
    expect(ok.allowed).toBe(true)
    expect(ok.keepsTheOldVersion).toBe(false)
    expect(ok.recordsBothCounts).toBe(true)
    expect(ok.statesTheTimeCostFirst).toBe(true)
  })

  it('keeps the old version on a held item', () => {
    expect(rewriteOneItem({ vaultUnlocked: true, underAHold: true }).keepsTheOldVersion).toBe(true)
  })
})

describe('bulkRewrite', () => {
  it('refuses while holds cover more than half the items', () => {
    expect(
      bulkRewrite({ heldItems: 6, itemCount: 10, stopped: false })
        .refusesWhileHoldsCoverMoreThanHalf,
    ).toBe(true)
    expect(
      bulkRewrite({ heldItems: 5, itemCount: 10, stopped: false })
        .refusesWhileHoldsCoverMoreThanHalf,
    ).toBe(false)
    expect(
      bulkRewrite({ heldItems: 0, itemCount: 0, stopped: false })
        .refusesWhileHoldsCoverMoreThanHalf,
    ).toBe(false)
  })

  it('can be stopped without a half written item and keeps records for a year', () => {
    const stopped = bulkRewrite({ heldItems: 1, itemCount: 10, stopped: true })
    expect(stopped.canBeStopped).toBe(true)
    expect(stopped.leavesNoItemHalfWritten).toBe(true)
    expect(stopped.recordsKeptForDays).toBe(BULK_REWRITE_RECORD_DAYS)
    expect(stopped.runsOnTheDevicesThatHoldTheKeys).toBe(true)
    expect(stopped.showsCountSizeAndTimeRange).toBe(true)
  })
})

describe('droppedAlgorithm', () => {
  it('gives a named reason and the export path from an older build', () => {
    const dropped = droppedAlgorithm({ algorithm: 'md5-legacy' })
    expect(dropped.namedReason).toBe(true)
    expect(dropped.showsPartialContent).toBe(false)
    expect(dropped.offersTheExportPathFromAnOlderBuild).toBe(true)
    expect(dropped.keepsASupportMatrixInTheHelp).toBe(true)
  })

  it('reads a supported algorithm normally', () => {
    expect(droppedAlgorithm({ algorithm: 'scrypt' }).namedReason).toBe(false)
  })
})

describe('accelerator', () => {
  it('produces the same output and records parameters only', () => {
    const acc = accelerator()
    expect(acc.sameOutputAsSoftware).toBe(true)
    expect(acc.recordsParametersNotTheImplementation).toBe(true)
    expect(acc.changesTheCount).toBe(false)
    expect(acc.softwarePathIsTheReference).toBe(true)
    expect(acc.cannotTellAFastAcceleratorInTheRecord).toBe(true)
  })
})

describe('salt', () => {
  it('refuses a short or reused salt without naming the other key', () => {
    expect(salt({ bytes: 15, reusedInThisVault: false }).accepted).toBe(false)
    expect(salt({ bytes: 16, reusedInThisVault: false }).accepted).toBe(true)
    const reused = salt({ bytes: 16, reusedInThisVault: true })
    expect(reused.accepted).toBe(false)
    expect(reused.refusalNamesTheOtherKey).toBe(false)
    expect(reused.isSecret).toBe(false)
    expect(reused.checkRunsOnTheClient).toBe(true)
    expect(reused.seesAnotherVault).toBe(false)
  })
})

describe('oldDevice', () => {
  it('waits longer and offers no lower cost setting', () => {
    const slow = oldDevice({ unlockSeconds: 45, settingExists: false })
    expect(slow.worksWithALongerWait).toBe(true)
    expect(slow.offersALowerCostSetting).toBe(false)
    expect(slow.changesTheIterationCount).toBe(false)
    expect(slow.statesADeviceClassRange).toBe(true)
    expect(slow.showsTheRecoveryPathPastMinutes).toBe(RECOVERY_PATH_MINUTES)
  })
})

describe('workspaceMinimumCost', () => {
  it('refuses a policy above the current default', () => {
    expect(
      workspaceMinimumCost({ policyCount: 900000, defaultCount: 600000, memberActs: true })
        .accepted,
    ).toBe(false)
    const ok = workspaceMinimumCost({
      policyCount: 600000,
      defaultCount: 600000,
      memberActs: false,
    })
    expect(ok.accepted).toBe(true)
    expect(ok.rewritesWithoutTheMember).toBe(false)
    expect(ok.enforcement).toBe('request')
    expect(ok.reportCountsItemsNotPeople).toBe(true)
    expect(ok.promptNamesTheAffectedCount).toBe(true)
  })
})
