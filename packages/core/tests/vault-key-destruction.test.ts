import { describe, expect, it } from 'vitest'
import {
  DESTRUCTION_ACK_WAIT_DAYS,
  KEY_DESTRUCTION_LIMITS,
  destroyOneVersion,
  destroyWorkspaceKey,
  destructionAllowed,
  destructionDuringSync,
  destructionInSharedItem,
  destructionProof,
  destructionScope,
  keyDestructionLimits,
  waitForDevices,
  withdrawDestruction,
} from '../src/private-vault'

describe('key destruction limits', () => {
  it('states the six things destroying a key cannot promise', () => {
    expect(keyDestructionLimits()).toEqual(KEY_DESTRUCTION_LIMITS)
    expect(KEY_DESTRUCTION_LIMITS.length).toBe(6)
    expect(KEY_DESTRUCTION_LIMITS).toContain('cannotRecoverTheContentAfterwards')
  })

  it('returns the same list on every call', () => {
    expect(keyDestructionLimits()).toBe(KEY_DESTRUCTION_LIMITS)
  })
})

describe('destructionScope', () => {
  it('deletes every wrapping and leaves the ciphertext to the deletion job', () => {
    const scope = destructionScope({ devicesHoldingTheKeyInMemory: 2 })
    expect(scope.deletesEveryWrapping).toBe(true)
    expect(scope.ciphertextStaysUntilTheDeletionJob).toBe(true)
    expect(scope.devicesLoseTheKeyOnTheirNextLock).toBe(true)
    expect(scope.failureReason).toBe('keyDestroyed')
  })

  it('is permanent and records no content hash', () => {
    const scope = destructionScope({ devicesHoldingTheKeyInMemory: 0 })
    expect(scope.reversible).toBe(false)
    expect(scope.recordsAContentHash).toBe(false)
    expect(scope.devicesLoseTheKeyOnTheirNextLock).toBe(false)
    expect(scope.tombstoneRecordsTimeAndActor).toBe(true)
  })
})

describe('destructionAllowed', () => {
  it('allows a normal item deletion when every device acknowledged', () => {
    const allowed = destructionAllowed({
      route: 'itemDeletion',
      legalHoldActive: false,
      unacknowledgedDevices: 0,
    })
    expect(allowed.allowed).toBe(true)
    expect(allowed.refusal).toBeNull()
  })

  it('refuses under a legal hold and while devices have not acknowledged', () => {
    expect(
      destructionAllowed({
        route: 'oneItemRequest',
        legalHoldActive: true,
        unacknowledgedDevices: 0,
      }).refusal,
    ).toBe('legalHold')
    expect(
      destructionAllowed({
        route: 'oneItemRequest',
        legalHoldActive: false,
        unacknowledgedDevices: 2,
      }).refusal,
    ).toBe('devicesHaveNotAcknowledged')
  })

  it('lets a legal order proceed and records the route', () => {
    const order = destructionAllowed({
      route: 'legalOrder',
      legalHoldActive: false,
      unacknowledgedDevices: 1,
    })
    expect(order.allowed).toBe(true)
    expect(order.recordedWithTheRouteName).toBe(true)
  })
})

describe('waitForDevices', () => {
  it('waits seven days and then proceeds with the devices that answered', () => {
    expect(DESTRUCTION_ACK_WAIT_DAYS).toBe(7)
    const waiting = waitForDevices({
      daysWaited: 2,
      devicesAcknowledged: 1,
      devicesSilent: 2,
      invalidatedDevices: 0,
    })
    expect(waiting.proceeds).toBe(false)
    expect(waiting.unansweredRecordedOnTheTombstone).toBe(0)
    const done = waitForDevices({
      daysWaited: 7,
      devicesAcknowledged: 1,
      devicesSilent: 2,
      invalidatedDevices: 0,
    })
    expect(done.proceeds).toBe(true)
    expect(done.unansweredRecordedOnTheTombstone).toBe(2)
  })

  it('never extends the wait for a device whose key was already invalidated', () => {
    expect(
      waitForDevices({
        daysWaited: 7,
        devicesAcknowledged: 1,
        devicesSilent: 0,
        invalidatedDevices: 1,
      }).waitExtendsForAnInvalidatedDevice,
    ).toBe(false)
  })
})

describe('destroyOneVersion', () => {
  it('destroys an old version and keeps the others readable', () => {
    const middle = destroyOneVersion({ version: 'middle', isCurrent: false })
    expect(middle.allowed).toBe(true)
    expect(middle.otherVersionsStayReadable).toBe(true)
    expect(middle.versionStaysInTheHistoryAsUnreadable).toBe(true)
    expect(middle.showsAPreviewOrSize).toBe(false)
  })

  it('refuses the current version', () => {
    const current = destroyOneVersion({ version: 'last', isCurrent: true })
    expect(current.allowed).toBe(false)
    expect(current.versionStaysInTheHistoryAsUnreadable).toBe(false)
    expect(current.availableWithEditRights).toBe(true)
  })
})

describe('destroyWorkspaceKey', () => {
  it('destroys the key only after the content deletion succeeds', () => {
    expect(
      destroyWorkspaceKey({ contentDeletionSucceeded: false, legalHoldActive: false })
        .destroysTheKey,
    ).toBe(false)
    const done = destroyWorkspaceKey({ contentDeletionSucceeded: true, legalHoldActive: false })
    expect(done.destroysTheKey).toBe(true)
    expect(done.sequence).toEqual(['deleteContent', 'destroyWorkspaceKey'])
    expect(done.failureBetweenLeavesTheKeyInPlace).toBe(true)
  })

  it('blocks on a legal hold and leaves the accounts own keys alone', () => {
    expect(
      destroyWorkspaceKey({ contentDeletionSucceeded: true, legalHoldActive: true }).destroysTheKey,
    ).toBe(false)
    const done = destroyWorkspaceKey({ contentDeletionSucceeded: true, legalHoldActive: false })
    expect(done.exportContainsKeyMaterial).toBe(false)
    expect(done.touchesTheAccountsOwnKeyMaterial).toBe(false)
  })
})

describe('destructionProof', () => {
  it('shows the wrapping count and no key value', () => {
    const proof = destructionProof({ itemDestroyed: true })
    expect(proof.proofIsTheTombstonePlusWrappings).toBe(true)
    expect(proof.showsWrappingCountAndAcknowledgedDevices).toBe(true)
    expect(proof.showsAKeyValueOrFingerprint).toBe(false)
    expect(proof.claimsAMemorisedKeyIsForgotten).toBe(false)
  })

  it('answers the verification question and says destroyed rather than gone', () => {
    expect(destructionProof({ itemDestroyed: true }).verificationAnswersDestroyed).toBe(true)
    expect(destructionProof({ itemDestroyed: false }).verificationAnswersDestroyed).toBe(false)
    expect(destructionProof({ itemDestroyed: true }).saysDestroyedNotGoneUntilTheJobCompletes).toBe(
      true,
    )
  })
})

describe('destructionInSharedItem', () => {
  it('reaches every reader and every conflict copy', () => {
    const shared = destructionInSharedItem({ readersWithTheVersionOpen: 3 })
    expect(shared.appliesToEveryWrapping).toBe(true)
    expect(shared.readersSeeItUnreadableOnTheNextSync).toBe(true)
    expect(shared.conflictCopyBecomesUnreadable).toBe(true)
    expect(shared.shareOnTheItemSurvives).toBe(true)
  })

  it('keeps a copy the reader made and does not name the owner', () => {
    const shared = destructionInSharedItem({ readersWithTheVersionOpen: 0 })
    expect(shared.readersKeepACopyTheyMade).toBe(true)
    expect(shared.noticeNamesTheOwner).toBe(false)
    expect(shared.readersSeeItUnreadableOnTheNextSync).toBe(false)
  })
})

describe('destructionDuringSync', () => {
  it('refuses an upload for a tombstoned version and retires the key', () => {
    const sync = destructionDuringSync({ uploadInFlight: true })
    expect(sync.refusesTheUpload).toBe(true)
    expect(sync.reason).toBe('keyDestroyed')
    expect(sync.retiresTheIdempotencyKey).toBe(true)
    expect(sync.checkedInTheSameTransactionAsAcceptance).toBe(true)
    expect(destructionDuringSync({ uploadInFlight: false }).refusesTheUpload).toBe(false)
  })
})

describe('withdrawDestruction', () => {
  it('allows a withdrawal before the tombstone and refuses it after', () => {
    const early = withdrawDestruction({
      tombstoneWritten: false,
      requestedByThePerson: true,
      requestedByAnOwner: false,
    })
    expect(early.allowed).toBe(true)
    expect(early.itemStaysReadable).toBe(true)
    expect(early.recordedWithActorAndTime).toBe(true)
    const late = withdrawDestruction({
      tombstoneWritten: true,
      requestedByThePerson: true,
      requestedByAnOwner: false,
    })
    expect(late.allowed).toBe(false)
    expect(late.refusal).toBe('permanent')
  })

  it('refuses someone who is neither the requester nor an owner', () => {
    const other = withdrawDestruction({
      tombstoneWritten: false,
      requestedByThePerson: false,
      requestedByAnOwner: false,
    })
    expect(other.allowed).toBe(false)
    expect(other.refusal).toBe('notTheRequester')
    expect(other.showsTheRemainingTime).toBe(true)
  })
})
