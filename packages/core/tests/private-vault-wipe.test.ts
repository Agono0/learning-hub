import { describe, expect, it } from 'vitest'
import {
  UNLOCK_ATTEMPT_LIMITS,
  UNLOCK_WORK_MS,
  WIPE_NOTICE_FROM,
  WIPE_THRESHOLD,
  unlockAttemptLimits,
  unlockWork,
  wipeNotice,
  wipeResult,
} from '../src/private-vault'

describe('wipe notice', () => {
  it('starts at ten tries and counts down to the wipe', () => {
    expect(WIPE_NOTICE_FROM).toBe(10)
    expect(wipeNotice({ wrongCount: 9, wipeEnabled: true }).shown).toBe(false)
    expect(wipeNotice({ wrongCount: WIPE_NOTICE_FROM, wipeEnabled: true }).shown).toBe(true)
    expect(wipeNotice({ wrongCount: 12, wipeEnabled: true }).remaining).toBe(WIPE_THRESHOLD - 12)
    expect(wipeNotice({ wrongCount: 20, wipeEnabled: true }).remaining).toBe(0)
  })

  it('never shows when the option is off', () => {
    expect(wipeNotice({ wrongCount: 12, wipeEnabled: false }).shown).toBe(false)
  })
})

describe('wipe result', () => {
  it('removes the local copy and keeps the server copy', () => {
    const result = wipeResult()
    expect(result.removesLocalKeys).toBe(true)
    expect(result.removesLocalCiphertext).toBe(true)
    expect(result.keepsTheServerCopy).toBe(true)
    expect(result.restoreNeedsThePassphrase).toBe(true)
    expect(result.logLineHoldsTheTimeOnly).toBe(true)
    expect(result.logFields).toEqual(['at', 'action'])
  })
})

describe('unlock work', () => {
  it('runs the derivation only when the gate is open', () => {
    const open = unlockWork({
      gateOpen: true,
      pasted: false,
      pasteForbidden: true,
      automationSignal: false,
    })
    expect(open.runsDerivation).toBe(true)
    expect(open.workMs).toBe(UNLOCK_WORK_MS)
    expect(open.trustsTheInputAsAPerson).toBe(true)
    const waiting = unlockWork({
      gateOpen: false,
      pasted: false,
      pasteForbidden: false,
      automationSignal: false,
    })
    expect(waiting.runsDerivation).toBe(false)
    expect(waiting.workMs).toBe(0)
  })

  it('refuses a paste when the setting forbids it', () => {
    const pasted = unlockWork({
      gateOpen: true,
      pasted: true,
      pasteForbidden: true,
      automationSignal: false,
    })
    expect(pasted.refusesThePaste).toBe(true)
    expect(pasted.runsDerivation).toBe(false)
  })

  it('does not trust input from an automation tool', () => {
    expect(
      unlockWork({ gateOpen: true, pasted: false, pasteForbidden: true, automationSignal: true })
        .trustsTheInputAsAPerson,
    ).toBe(false)
  })
})

describe('unlock attempt limits', () => {
  it('states the six things failed tries cannot promise', () => {
    expect(unlockAttemptLimits()).toEqual(UNLOCK_ATTEMPT_LIMITS)
    expect(UNLOCK_ATTEMPT_LIMITS.length).toBe(6)
  })
})
