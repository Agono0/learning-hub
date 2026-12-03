import { describe, expect, it } from 'vitest'
import {
  DUAL_CODE_ATTEMPTS,
  DUAL_CONTROL_LIMITS,
  DUAL_CONTROL_PARTS,
  DUAL_SESSION_MINUTES,
  archived,
  bothOffline,
  copyRefused,
  dualControlLimits,
  dualDelete,
  holderLeaves,
  inAFolder,
  session,
  splitBetweenHolders,
  unavailableHolder,
} from '../src/vault'

describe('dual control limits', () => {
  it('states the six things a two person open cannot promise', () => {
    expect(dualControlLimits()).toEqual(DUAL_CONTROL_LIMITS)
    expect(DUAL_CONTROL_LIMITS.length).toBe(6)
    expect(DUAL_CONTROL_PARTS).toBe(2)
  })
})

describe('splitBetweenHolders', () => {
  it('refuses the same person twice and offers no third part', () => {
    expect(splitBetweenHolders({ holders: 2, samePersonTwice: false }).accepted).toBe(true)
    expect(splitBetweenHolders({ holders: 2, samePersonTwice: true }).accepted).toBe(false)
    expect(splitBetweenHolders({ holders: 3, samePersonTwice: false }).accepted).toBe(false)
    const split = splitBetweenHolders({ holders: 2, samePersonTwice: false })
    expect(split.parts).toBe(DUAL_CONTROL_PARTS)
    expect(split.onePartOpens).toBe(false)
    expect(split.namesTheHolders).toBe(true)
    expect(split.aThirdPartExists).toBe(false)
  })
})

describe('session', () => {
  it('meets the parts on one device inside five minutes', () => {
    const ok = session({ codeAttempts: 1, minutesElapsed: 2 })
    expect(ok.partsMeetOnTheServer).toBe(false)
    expect(ok.partsMeetOnOneDevice).toBe(true)
    expect(ok.minutes).toBe(DUAL_SESSION_MINUTES)
    expect(ok.codeIsSixDigits).toBe(true)
    expect(ok.expired).toBe(false)
    expect(ok.sessionEndsAfterAttempts).toBe(false)
  })

  it('ends after three wrong codes and on expiry', () => {
    expect(
      session({ codeAttempts: DUAL_CODE_ATTEMPTS, minutesElapsed: 1 }).sessionEndsAfterAttempts,
    ).toBe(true)
    expect(session({ codeAttempts: 0, minutesElapsed: DUAL_SESSION_MINUTES }).expired).toBe(true)
    expect(session({ codeAttempts: 0, minutesElapsed: 0 }).codeAttempts).toBe(DUAL_CODE_ATTEMPTS)
  })
})

describe('unavailableHolder', () => {
  it('waits and offers no override', () => {
    const waiting = unavailableHolder({ available: 1 })
    expect(waiting.waits).toBe(true)
    expect(waiting.overrideExists).toBe(false)
    expect(waiting.namesTheRecoveryPath).toBe(true)
    expect(waiting.replacementNeedsBothRemainingParties).toBe(true)
    expect(unavailableHolder({ available: 2 }).waits).toBe(false)
  })
})

describe('holderLeaves', () => {
  it('makes the item unopenable until a replacement', () => {
    const left = holderLeaves()
    expect(left.deletesThePart).toBe(true)
    expect(left.unopenableUntilAReplacement).toBe(true)
    expect(left.theRemainingPartWorksAlone).toBe(false)
    expect(left.tellsTheOtherHolderOnce).toBe(true)
  })
})

describe('copyRefused', () => {
  it('refuses a copy and allows reading on screen', () => {
    const copy = copyRefused()
    expect(copy.refused).toBe(true)
    expect(copy.namesTheReason).toBe(true)
    expect(copy.readingOnScreenAllowed).toBe(true)
    expect(copy.exportOffered).toBe(false)
  })
})

describe('inAFolder', () => {
  it('shows the name and not the value to a folder reader', () => {
    const folder = inAFolder({ folderReader: true })
    expect(folder.seesTheName).toBe(true)
    expect(folder.opensTheValue).toBe(false)
    expect(folder.holdersCanBeOutsideTheFolder).toBe(true)
    expect(folder.movingBetweenFoldersChangesTheHolders).toBe(false)
  })
})

describe('bothOffline', () => {
  it('needs both holders at once and queues nothing', () => {
    const both = bothOffline()
    expect(both.needsBothAtOnce).toBe(true)
    expect(both.saysSoAtCreation).toBe(true)
    expect(both.queuesAPartForLater).toBe(false)
    expect(both.sessionRestartsOnExpiry).toBe(true)
  })
})

describe('dualDelete', () => {
  it('needs both holders to delete', () => {
    expect(dualDelete({ holderConfirmations: 1 }).allowed).toBe(false)
    const both = dualDelete({ holderConfirmations: 2 })
    expect(both.allowed).toBe(true)
    expect(both.needsBothHolders).toBe(true)
    expect(both.trashWindowApplies).toBe(true)
    expect(both.aRefusalEndsTheDelete).toBe(true)
  })
})

describe('archived', () => {
  it('allows an open and refuses a replacement or delete', () => {
    const open = archived({ action: 'open' })
    expect(open.allowed).toBe(true)
    expect(open.writesWorkspaceContent).toBe(false)
    expect(archived({ action: 'replace' }).allowed).toBe(false)
    expect(archived({ action: 'delete' }).allowed).toBe(false)
    expect(archived({ action: 'delete' }).writesWorkspaceContent).toBe(true)
  })
})
