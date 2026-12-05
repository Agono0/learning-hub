import { describe, expect, it } from 'vitest'
import {
  BUSY_FACTOR,
  CANCEL_AFTER_SECONDS,
  DEFAULT_SESSION_HOURS,
  DERIVATION_LIMITS,
  PBKDF2_ITERATIONS,
  SHARED_SESSION_HOURS,
  SLOW_STAGE_SECONDS,
  VERY_SLOW_SECONDS,
  busyDevice,
  cancelUnlock,
  derivationCost,
  derivationKilled,
  derivationLimits,
  derivationStages,
  measuredDuration,
  onlyDevice,
  secondFactor,
  sharedMachine,
} from '../src/private-vault'

describe('derivation limits', () => {
  it('states the six things the wait cannot promise', () => {
    expect(derivationLimits()).toEqual(DERIVATION_LIMITS)
    expect(DERIVATION_LIMITS.length).toBe(6)
    expect(PBKDF2_ITERATIONS).toBe(210000)
  })
})

describe('derivationCost', () => {
  it('keeps one cost and never lowers it for a slow device', () => {
    const slow = derivationCost({ deviceEstimateMs: 9000 })
    expect(slow.iterations).toBe(PBKDF2_ITERATIONS)
    expect(slow.lowersTheCostForASlowDevice).toBe(false)
    expect(slow.showsAnEstimate).toBe(true)
    expect(slow.runsOffTheMainThread).toBe(true)
  })

  it('uses this device estimate when there is one and the table otherwise', () => {
    const measured = derivationCost({ deviceEstimateMs: 1200 })
    expect(measured.estimateFromThisDevice).toBe(true)
    expect(measured.estimateFromTheTable).toBe(false)
    const table = derivationCost({ deviceEstimateMs: null })
    expect(table.estimateFromThisDevice).toBe(false)
    expect(table.estimateFromTheTable).toBe(true)
    expect(table.storedPerDevice).toBe(true)
  })
})

describe('derivationStages', () => {
  it('names three stages and shows no percentage', () => {
    const stages = derivationStages({ stage: 'deriving' })
    expect(stages.stages).toEqual(['reading', 'deriving', 'unwrapping'])
    expect(stages.showsAPercentage).toBe(false)
    expect(stages.stillWorkingAfterSeconds).toBe(SLOW_STAGE_SECONDS)
    expect(stages.namesTheFailedStage).toBe(true)
  })
})

describe('derivationKilled', () => {
  it('leaves no partial key and starts the next attempt clean', () => {
    const killed = derivationKilled({ failuresInARow: 1 })
    expect(killed.leavesAPartialKey).toBe(false)
    expect(killed.nextAttemptStartsClean).toBe(true)
    expect(killed.writesToStorage).toBe(false)
    expect(killed.offersARetry).toBe(true)
  })

  it('offers the recovery key path after three failures in a row', () => {
    expect(derivationKilled({ failuresInARow: 2 }).offersTheRecoveryKeyPath).toBe(false)
    expect(derivationKilled({ failuresInARow: 3 }).offersTheRecoveryKeyPath).toBe(true)
    expect(derivationKilled({ failuresInARow: 3 }).failureCountResetsOnSuccess).toBe(true)
  })
})

describe('busyDevice', () => {
  it('says the device is busy without touching the cost or the estimate', () => {
    const busy = busyDevice({ durationMs: 5000, estimateMs: 1000 })
    expect(busy.showsABusyLine).toBe(true)
    expect(busy.suggestsLoweringTheCost).toBe(false)
    expect(busy.lowersTheStoredEstimate).toBe(false)
    expect(busy.costUnchanged).toBe(true)
    expect(BUSY_FACTOR).toBe(3)
  })

  it('stays quiet when the wait is within the estimate', () => {
    const quiet = busyDevice({ durationMs: 2500, estimateMs: 1000 })
    expect(quiet.showsABusyLine).toBe(false)
    expect(quiet.lineShownOncePerUnlock).toBe(true)
  })
})

describe('cancelUnlock', () => {
  it('offers cancel during the slow stages and not during unwrapping', () => {
    expect(cancelUnlock({ stage: 'deriving' }).cancelOffered).toBe(true)
    expect(cancelUnlock({ stage: 'reading' }).cancelOffered).toBe(true)
    expect(cancelUnlock({ stage: 'unwrapping' }).cancelOffered).toBe(false)
    expect(cancelUnlock({ stage: 'deriving' }).offeredAfterSeconds).toBe(CANCEL_AFTER_SECONDS)
  })

  it('discards the work, counts it as nothing and leaves no key', () => {
    const cancelled = cancelUnlock({ stage: 'deriving' })
    expect(cancelled.discardsTheWork).toBe(true)
    expect(cancelled.countsAsAFailure).toBe(false)
    expect(cancelled.leavesAKeyInMemory).toBe(false)
    expect(cancelled.restartsFromTheBeginning).toBe(true)
  })
})

describe('onlyDevice', () => {
  it('derives once per session on a slow only device', () => {
    const fresh = onlyDevice({ unlockSeconds: 30, sessionOpen: false })
    expect(fresh.derivesAgainWithinTheSession).toBe(true)
    expect(fresh.sessionHours).toBe(DEFAULT_SESSION_HOURS)
    expect(fresh.extendsTheDefaultSession).toBe(false)
    expect(onlyDevice({ unlockSeconds: 30, sessionOpen: true }).derivesAgainWithinTheSession).toBe(
      false,
    )
  })

  it('offers the recovery key path past a minute', () => {
    expect(
      onlyDevice({ unlockSeconds: VERY_SLOW_SECONDS, sessionOpen: true }).offersTheRecoveryKeyPath,
    ).toBe(false)
    expect(
      onlyDevice({ unlockSeconds: VERY_SLOW_SECONDS + 1, sessionOpen: true })
        .offersTheRecoveryKeyPath,
    ).toBe(true)
    expect(onlyDevice({ unlockSeconds: 30, sessionOpen: false }).helpStatesARange).toBe(true)
  })
})

describe('sharedMachine', () => {
  it('shortens the session and keeps the same cost', () => {
    const shared = sharedMachine({ sharedDevice: true })
    expect(shared.sessionHours).toBe(SHARED_SESSION_HOURS)
    expect(shared.iterations).toBe(PBKDF2_ITERATIONS)
    expect(shared.saysTheSessionIsShort).toBe(true)
    expect(shared.offersToRememberTheKey).toBe(false)
    expect(shared.clearsTheKeyAtSessionEnd).toBe(true)
  })

  it('leaves a personal device at the default session', () => {
    const own = sharedMachine({ sharedDevice: false })
    expect(own.sessionHours).toBe(DEFAULT_SESSION_HOURS)
    expect(own.offersToRememberTheKey).toBe(true)
    expect(own.saysTheSessionIsShort).toBe(false)
  })
})

describe('secondFactor', () => {
  it('checks the factor before starting the derivation', () => {
    expect(secondFactor({ factorValid: false }).order).toEqual(['factor', 'derivation'])
    expect(secondFactor({ factorValid: false }).startsTheDerivation).toBe(false)
    expect(secondFactor({ factorValid: true }).startsTheDerivation).toBe(true)
    expect(secondFactor({ factorValid: false }).reportsAWrongFactorFirst).toBe(true)
  })

  it('keeps estimates separate per factor', () => {
    const factor = secondFactor({ factorValid: true })
    expect(factor.estimatesStoredSeparately).toBe(true)
    expect(factor.networkFactorShowsItsOwnLine).toBe(true)
  })
})

describe('measuredDuration', () => {
  it('measures on the monotonic counter and ignores a clock jump', () => {
    const measured = measuredDuration({ counterReset: false })
    expect(measured.usesTheMonotonicCounter).toBe(true)
    expect(measured.aClockJumpChangesTheMeasurement).toBe(false)
    expect(measured.dropsTheEstimateOnACounterReset).toBe(false)
    expect(measured.correctsAMismatchedEstimate).toBe(false)
  })

  it('drops the estimate and falls back to the table after a reset', () => {
    const reset = measuredDuration({ counterReset: true })
    expect(reset.dropsTheEstimateOnACounterReset).toBe(true)
    expect(reset.fallsBackToTheTable).toBe(true)
  })
})
