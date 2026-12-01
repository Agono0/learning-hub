import { describe, expect, it } from 'vitest'
import {
  INVITE_REGISTRATION_RETRIES,
  INVITE_WRAP_LIMITS,
  INVITE_WRAP_QUEUE_PASS,
  existingDeviceKey,
  failedRegistration,
  firstSignIn,
  inviteRecord,
  inviteWrapLimits,
  unacceptedInvite,
  withdrawnInvite,
  wrapQueue,
  wrapSurvivesItsMaker,
  wrongKeyWrap,
} from '../src/private-vault'

describe('invite wrap limits', () => {
  it('states the six things an invite wrap cannot promise', () => {
    expect(inviteWrapLimits()).toEqual(INVITE_WRAP_LIMITS)
    expect(INVITE_WRAP_LIMITS.length).toBe(6)
    expect(INVITE_WRAP_QUEUE_PASS).toBe(1000)
  })
})

describe('inviteRecord', () => {
  it('holds no key material before the person signs in', () => {
    const pending = inviteRecord({ signedIn: false })
    expect(pending.holdsKeyMaterial).toBe(false)
    expect(pending.storesAPendingWrap).toBe(true)
    expect(pending.wrapExists).toBe(false)
    expect(pending.showsTheWaitingLine).toBe(true)
    expect(pending.createsAKeyOnTheServer).toBe(false)
  })

  it('has a wrap once the person signs in', () => {
    expect(inviteRecord({ signedIn: true }).wrapExists).toBe(true)
    expect(inviteRecord({ signedIn: true }).showsTheWaitingLine).toBe(false)
  })
})

describe('firstSignIn', () => {
  it('opens no item before the first wrap', () => {
    const waiting = firstSignIn({ wrapExists: false })
    expect(waiting.opensAnItem).toBe(false)
    expect(waiting.createsTheKeyPairLocally).toBe(true)
    expect(waiting.privateKeyStaysOnTheDevice).toBe(true)
    expect(waiting.publishesAProofOfPossession).toBe(true)
    expect(waiting.readsThePlainPartAtOnce).toBe(true)
  })

  it('clears the waiting state on the first wrap', () => {
    const ready = firstSignIn({ wrapExists: true })
    expect(ready.opensAnItem).toBe(true)
    expect(ready.clearsTheWaitingStateOnTheFirstWrap).toBe(true)
  })
})

describe('existingDeviceKey', () => {
  it('keeps one key per account and not per workspace', () => {
    const key = existingDeviceKey({ workspaces: 4 })
    expect(key.reusesTheDeviceKeyPair).toBe(true)
    expect(key.keysPerAccount).toBe(1)
    expect(key.keysPerWorkspace).toBe(0)
    expect(key.wrapNamesTheWorkspace).toBe(true)
    expect(key.sharesItemKeysAcrossWorkspaces).toBe(false)
  })
})

describe('wrongKeyWrap', () => {
  it('refuses a wrap for another person and lists a mismatched fingerprint', () => {
    const wrongPerson = wrongKeyWrap({
      personMatches: false,
      workspaceMatches: true,
      fingerprintMatches: true,
    })
    expect(wrongPerson.refusedByTheClient).toBe(true)
    expect(wrongPerson.removesTheWrap).toBe(false)
    expect(
      wrongKeyWrap({ personMatches: true, workspaceMatches: true, fingerprintMatches: false })
        .reportedAsAWrongKey,
    ).toBe(true)
    expect(
      wrongKeyWrap({ personMatches: true, workspaceMatches: true, fingerprintMatches: false })
        .listedForReview,
    ).toBe(true)
  })

  it('accepts a matching wrap', () => {
    const good = wrongKeyWrap({
      personMatches: true,
      workspaceMatches: true,
      fingerprintMatches: true,
    })
    expect(good.refusedByTheClient).toBe(false)
    expect(good.reportedAsAWrongKey).toBe(false)
  })
})

describe('unacceptedInvite', () => {
  it('leaves no wrap record and needs a new invite once expired', () => {
    const expired = unacceptedInvite({ expired: true })
    expect(expired.leavesAWrapRecord).toBe(false)
    expect(expired.createsKeyMaterial).toBe(false)
    expect(expired.showsAsExpired).toBe(true)
    expect(expired.acceptingNeedsANewInvite).toBe(true)
    expect(unacceptedInvite({ expired: false }).acceptingNeedsANewInvite).toBe(false)
  })
})

describe('withdrawnInvite', () => {
  it('removes the wrap and denies the next request', () => {
    const withdrawn = withdrawnInvite({ itemKeyRotated: false })
    expect(withdrawn.removesTheWrapRows).toBe(true)
    expect(withdrawn.deniesTheNextRequest).toBe(true)
    expect(withdrawn.keepsWhatTheyAlreadyOpened).toBe(true)
    expect(withdrawn.offersRotation).toBe(true)
    expect(withdrawn.notifiesThePerson).toBe(false)
    expect(withdrawn.reachesALocalCopy).toBe(false)
  })

  it('closes the opened item once the key is rotated', () => {
    expect(withdrawnInvite({ itemKeyRotated: true }).keepsWhatTheyAlreadyOpened).toBe(false)
  })
})

describe('wrapSurvivesItsMaker', () => {
  it('stays valid after the maker leaves and is removed as a withdrawal', () => {
    const wrap = wrapSurvivesItsMaker()
    expect(wrap.keepsTheMakerId).toBe(true)
    expect(wrap.invalidatedByTheMakersDeparture).toBe(false)
    expect(wrap.shownAsHistory).toBe(true)
    expect(wrap.removingTheWrapIsAWithdrawal).toBe(true)
    expect(wrap.removalRotatesTheItemKey).toBe(false)
  })
})

describe('wrapQueue', () => {
  it('queues one entry per item and passes in thousands', () => {
    expect(wrapQueue({ items: 400 }).passes).toBe(1)
    expect(wrapQueue({ items: 1000 }).passes).toBe(1)
    expect(wrapQueue({ items: 1001 }).passes).toBe(2)
    const queue = wrapQueue({ items: 2500 })
    expect(queue.oneEntryPerItem).toBe(true)
    expect(queue.passLimit).toBe(INVITE_WRAP_QUEUE_PASS)
    expect(queue.removesAnEntryWhenItsWrapExists).toBe(true)
    expect(queue.showsTheWaitingCount).toBe(true)
  })
})

describe('failedRegistration', () => {
  it('publishes nothing and keeps the local key pair', () => {
    const failed = failedRegistration({ failuresInARow: 1 })
    expect(failed.publishesNothing).toBe(true)
    expect(failed.keepsTheKeyPairLocally).toBe(true)
    expect(failed.blocksPlainItems).toBe(false)
    expect(failed.offersARetry).toBe(true)
    expect(failed.recordsTheResultOnTheDevice).toBe(true)
  })

  it('offers the sign out path at three failures', () => {
    expect(
      failedRegistration({ failuresInARow: INVITE_REGISTRATION_RETRIES }).offersSignOutAtFailures,
    ).toBe(3)
  })
})
