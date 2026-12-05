/**
 * The one-time secret rule set (spec 27.98 ENC-980..989), moved here when `core/vault/one-time.ts`
 * was deleted as a second copy of `private-vault/one-time.ts`. The rules moved with the test: a rule
 * that loses its test on the way out is how a rule comes back broken.
 */
import { describe, expect, it } from 'vitest'
import {
  ONE_TIME_CONFIRM_PRESSES,
  ONE_TIME_EXPIRY_DAYS,
  ONE_TIME_LIMITS,
  ONE_TIME_LINK_HOURS,
  copyAllowed,
  failedRead,
  inAWorkspace,
  neverOpened,
  offlineDevice,
  oneTimeItem,
  oneTimeLimits,
  oneTimeLink,
  secondOpen,
  twoRecipients,
  wantsTwoReads,
} from '../src/private-vault/one-time'

describe('one time limits', () => {
  it('states the six things one read cannot promise', () => {
    expect(oneTimeLimits()).toEqual(ONE_TIME_LIMITS)
    expect(ONE_TIME_LIMITS.length).toBe(6)
    expect(ONE_TIME_LINK_HOURS).toBe(24)
    expect(ONE_TIME_EXPIRY_DAYS).toBe(7)
    expect(ONE_TIME_CONFIRM_PRESSES).toBe(1)
  })
})

describe('oneTimeItem', () => {
  it('deletes before showing and cannot be edited', () => {
    const fresh = oneTimeItem({ opens: 0 })
    expect(fresh.flagInTheEncryptedHeader).toBe(true)
    expect(fresh.tombstoneWrittenWithTheRead).toBe(true)
    expect(fresh.deleteBeforeShow).toBe(true)
    expect(fresh.opensLeft).toBe(1)
    expect(fresh.editableAfterCreation).toBe(false)
    expect(fresh.creatorSeesTheOpen).toBe(false)
    expect(oneTimeItem({ opens: 1 }).opensLeft).toBe(0)
  })
})

describe('secondOpen', () => {
  it('returns nothing after the first open', () => {
    expect(secondOpen({ opens: 0 }).returnsAValue).toBe(true)
    const after = secondOpen({ opens: 1 })
    expect(after.returnsAValue).toBe(false)
    expect(after.showsTheDeletedState).toBe(true)
  })
})

describe('oneTimeLink', () => {
  it('works once, names nothing and needs no account', () => {
    const unused = oneTimeLink({ tokenUses: 0 })
    expect(unused.tokenNamesTheItem).toBe(false)
    expect(unused.expiresInHours).toBe(ONE_TIME_LINK_HOURS)
    expect(unused.consumedOnce).toBe(true)
    expect(unused.usable).toBe(true)
    expect(unused.needsAnAccount).toBe(false)
    expect(unused.creatorSeesTheOpenTime).toBe(false)
  })

  it('is spent after one use', () => {
    const used = oneTimeLink({ tokenUses: 1 })
    expect(used.usable).toBe(false)
    expect(used.creatorSeesTheOpenTime).toBe(true)
  })
})

describe('neverOpened', () => {
  it('deletes at seven days and tells the creator once', () => {
    expect(neverOpened({ daysSinceCreation: 6 }).deletedAtExpiry).toBe(false)
    const expired = neverOpened({ daysSinceCreation: ONE_TIME_EXPIRY_DAYS })
    expect(expired.expiryDays).toBe(ONE_TIME_EXPIRY_DAYS)
    expect(expired.deletedAtExpiry).toBe(true)
    expect(expired.creatorToldOnce).toBe(true)
    expect(expired.earlyDeleteAllowed).toBe(true)
    expect(expired.expiryShownToTheCreatorOnly).toBe(true)
  })
})

describe('offlineDevice', () => {
  it('drops the value at the next sync and never remote wipes', () => {
    const offline = offlineDevice()
    expect(offline.serverCopyGoneFirst).toBe(true)
    expect(offline.dropsTheValueAtTheNextSync).toBe(true)
    expect(offline.theLocalCopyNeedsAnUnlock).toBe(true)
    expect(offline.remoteWipeAttempted).toBe(false)
    expect(offline.creatorLineNamesTheUnsyncedCopy).toBe(true)
  })
})

describe('copyAllowed', () => {
  it('shows the line first and records the copy', () => {
    const copy = copyAllowed({ copyingTurnedOff: false })
    expect(copy.lineBeforeTheValue).toBe(true)
    expect(copy.copyAvailable).toBe(true)
    expect(copy.copyEventRecorded).toBe(true)
    expect(copy.screenshotBlockClaimed).toBe(false)
  })

  it('reads only when the creator turned copying off', () => {
    const readOnly = copyAllowed({ copyingTurnedOff: true })
    expect(readOnly.copyAvailable).toBe(false)
    expect(readOnly.copyEventRecorded).toBe(false)
  })
})

describe('twoRecipients', () => {
  it('refuses a second address and offers two items', () => {
    const one = twoRecipients({ addresses: 1 })
    expect(one.accepted).toBe(true)
    expect(one.offersTwoItems).toBe(false)
    const two = twoRecipients({ addresses: 2 })
    expect(two.accepted).toBe(false)
    expect(two.refusalNamesTheLine).toBe(true)
    expect(two.offersTwoItems).toBe(true)
    expect(two.tokensDiffer).toBe(true)
    expect(two.readsAreIndependent).toBe(true)
  })
})

describe('failedRead', () => {
  it('loses the value after the delete and records it', () => {
    const failed = failedRead({ deleteHappened: true })
    expect(failed.valueLost).toBe(true)
    expect(failed.creatorToldOnce).toBe(true)
    expect(failed.newItemIsTheOnlyRemedy).toBe(true)
    expect(failed.failureRecordedWithTheTime).toBe(true)
    expect(failedRead({ deleteHappened: false }).valueLost).toBe(false)
  })
})

describe('inAWorkspace', () => {
  it('lets the grants govern and keeps the name after the read', () => {
    const inside = inAWorkspace({ intendedReaderNamed: true })
    expect(inside.grantsGovernTheOpen).toBe(true)
    expect(inside.theFirstOpenerConsumesIt).toBe(true)
    expect(inside.theNameStaysAfterTheRead).toBe(true)
    expect(inside.theIntendedReaderNarrowsIt).toBe(true)
    expect(inside.aSecondPersonFindsItGone).toBe(true)
    expect(inAWorkspace({ intendedReaderNamed: false }).theIntendedReaderNarrowsIt).toBe(false)
  })
})

describe('wantsTwoReads', () => {
  it('needs one press and offers no peek', () => {
    const unconfirmed = wantsTwoReads({ confirmed: false })
    expect(unconfirmed.confirmPresses).toBe(ONE_TIME_CONFIRM_PRESSES)
    expect(unconfirmed.readsWithoutConfirm).toBe(false)
    expect(unconfirmed.peekOffered).toBe(false)
    expect(unconfirmed.namesTheNormalItemPath).toBe(true)
    expect(unconfirmed.readAllowed).toBe(false)
    expect(wantsTwoReads({ confirmed: true }).readAllowed).toBe(true)
  })
})
