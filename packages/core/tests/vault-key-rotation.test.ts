import { describe, expect, it } from 'vitest'
import {
  KEY_ROTATION_LIMITS,
  ROTATION_TRIGGER_REASONS,
  departure,
  epochAfterRotation,
  failedRotation,
  keyRotationLimits,
  reEncryptionJob,
  rotationAudit,
  rotationCost,
  rotationNotUnread,
  rotationOwners,
  staleDeviceWrite,
} from '../src/private-vault'

describe('key rotation limits', () => {
  it('states the six things a rotation cannot promise', () => {
    expect(keyRotationLimits()).toEqual(KEY_ROTATION_LIMITS)
    expect(KEY_ROTATION_LIMITS.length).toBe(6)
    expect(KEY_ROTATION_LIMITS).toContain('cannotUnreadContentThePersonAlreadyReadOrCached')
  })

  it('returns the same list on every call', () => {
    expect(keyRotationLimits()).toBe(KEY_ROTATION_LIMITS)
  })
})

describe('departure', () => {
  const base = {
    heldTheWorkspaceKey: false,
    policyRequiresRotation: false,
    ownerAsked: false,
    guestWithItemLevelAccess: false,
  }

  it('revokes device keys and shares by default and changes no epoch', () => {
    const left = departure(base)
    expect(left.revokesDeviceKeys).toBe(true)
    expect(left.removesShares).toBe(true)
    expect(left.rotationTriggered).toBe(false)
    expect(left.reason).toBeNull()
    expect(left.epochChangedWithoutAReason).toBe(false)
  })

  it('triggers on the three stated reasons only', () => {
    expect(departure({ ...base, heldTheWorkspaceKey: true }).reason).toBe(
      'thePersonHeldTheWorkspaceKey',
    )
    expect(departure({ ...base, policyRequiresRotation: true }).reason).toBe(
      'theWorkspacePolicyRequiresRotationOnDeparture',
    )
    expect(departure({ ...base, ownerAsked: true }).reason).toBe('anOwnerAskedForIt')
    expect(ROTATION_TRIGGER_REASONS.length).toBe(3)
  })

  it('needs a second approver only when an owner asked, and revokes before rotating', () => {
    expect(departure({ ...base, ownerAsked: true }).needsASecondApprover).toBe(true)
    expect(departure({ ...base, policyRequiresRotation: true }).needsASecondApprover).toBe(false)
    expect(departure({ ...base, heldTheWorkspaceKey: true }).revocationPrecedesRotation).toBe(true)
  })

  it('triggers nothing for a guest with item level access', () => {
    const guest = departure({ ...base, heldTheWorkspaceKey: true, guestWithItemLevelAccess: true })
    expect(guest.rotationTriggered).toBe(false)
    expect(guest.guestTriggersNothing).toBe(true)
  })
})

describe('epochAfterRotation', () => {
  it('increments the epoch and records it per item', () => {
    const epoch = epochAfterRotation({ currentEpoch: 4, itemEpoch: 4, rotationsSoFar: 4 })
    expect(epoch.currentEpoch).toBe(4)
    expect(epoch.itemEpoch).toBe(4)
    expect(epoch.incrementsPerRotation).toBe(true)
    expect(epoch.reusesANumber).toBe(false)
    expect(epoch.headerStatesTheEpochInClear).toBe(true)
  })

  it('lets a reader with only the new key read new content, not old content', () => {
    expect(
      epochAfterRotation({ currentEpoch: 4, itemEpoch: 4, rotationsSoFar: 4 })
        .readerWithOnlyTheNewKeyReadsOldContent,
    ).toBe(true)
    expect(
      epochAfterRotation({ currentEpoch: 4, itemEpoch: 3, rotationsSoFar: 4 })
        .readerWithOnlyTheNewKeyReadsOldContent,
    ).toBe(false)
  })

  it('keeps the old key while referenced and fetches it on demand', () => {
    const epoch = epochAfterRotation({ currentEpoch: 2, itemEpoch: 1, rotationsSoFar: 2 })
    expect(epoch.oldKeyKeptWhileReferenced).toBe(true)
    expect(epoch.oldKeyFetchedOnDemand).toBe(true)
    expect(epoch.monotonic).toBe(true)
  })
})

describe('rotationNotUnread', () => {
  it('says a cached copy stays readable and a never connecting device is untouched', () => {
    const honest = rotationNotUnread({ epochsReadable: 2 })
    expect(honest.cachedCopiesStayReadable).toBe(true)
    expect(honest.neverConnectingDeviceUnaffected).toBe(true)
    expect(honest.deviceWithTheOldKeyStillDecryptsOldItems).toBe(true)
  })

  it('shows the per epoch summary and keeps re-encryption a separate job', () => {
    expect(rotationNotUnread({ epochsReadable: 0 }).summaryListsEpochsWithCounts).toBe(false)
    expect(rotationNotUnread({ epochsReadable: 1 }).summaryListsEpochsWithCounts).toBe(true)
    expect(rotationNotUnread({ epochsReadable: 1 }).oneSentenceShown).toBe(true)
    expect(rotationNotUnread({ epochsReadable: 1 }).reEncryptingOldContentIsASeparateJob).toBe(true)
  })
})

describe('reEncryptionJob', () => {
  it('runs in batches of fifty, resumes, and re-encrypts current versions only', () => {
    const job = reEncryptionJob({ items: 120, restartedAtBatch: 1 })
    expect(job.batchSize).toBe(50)
    expect(job.resumable).toBe(true)
    expect(job.currentVersionsOnly).toBe(true)
    expect(job.olderVersionsStayOnTheOldEpoch).toBe(true)
    expect(job.itemsDone).toBe(50)
  })

  it('audits the epoch pair per batch and keeps the old key while history references it', () => {
    const job = reEncryptionJob({ items: 10, restartedAtBatch: 0 })
    expect(job.auditRowPerBatch).toBe(true)
    expect(job.auditRowCarriesTheEpochPair).toBe(true)
    expect(job.cancelLeavesAMixOfEpochs).toBe(true)
    expect(job.deletesTheOldKeyWhileHistoryReferencesIt).toBe(false)
  })
})

describe('rotationCost', () => {
  it('shows the three counts and separates the two costs', () => {
    const cost = rotationCost({ items: 100, versions: 300, devices: 2 })
    expect(cost.items).toBe(100)
    expect(cost.versions).toBe(300)
    expect(cost.devices).toBe(2)
    expect(cost.rotationAndReEncryptionCostsSeparate).toBe(true)
    expect(cost.decryptsNothing).toBe(true)
  })

  it('warns above fifty thousand items with an hours estimate', () => {
    expect(rotationCost({ items: 50000, versions: 0, devices: 1 }).warns).toBe(false)
    const big = rotationCost({ items: 120000, versions: 0, devices: 1 })
    expect(big.warns).toBe(true)
    expect(big.hoursEstimate).toBe(6)
  })
})

describe('staleDeviceWrite', () => {
  it('accepts the write under the old epoch and never drops it', () => {
    const stale = staleDeviceWrite({ pendingWrites: 2 })
    expect(stale.acceptsTheWrite).toBe(true)
    expect(stale.uploadsUnderTheOldEpoch).toBe(true)
    expect(stale.rejectsTheWrite).toBe(false)
    expect(stale.dropsTheWrite).toBe(false)
    expect(stale.theJobPicksItUp).toBe(true)
  })

  it('shows a notice and audits the epoch', () => {
    expect(staleDeviceWrite({ pendingWrites: 1 }).noticeShown).toBe(true)
    expect(staleDeviceWrite({ pendingWrites: 0 }).noticeShown).toBe(false)
    expect(staleDeviceWrite({ pendingWrites: 1 }).auditedWithTheEpoch).toBe(true)
  })
})

describe('failedRotation', () => {
  it('changes the epoch in one transaction and stores the key first', () => {
    const failed = failedRotation({ failedStep: 'reEncryptionBatch' })
    expect(failed.epochChangeIsOneTransaction).toBe(true)
    expect(failed.keyStoredBeforeTheAnnouncement).toBe(true)
    expect(failed.mixOfEpochsIsValid).toBe(true)
    expect(failed.failedStepRecorded).toBe('reEncryptionBatch')
  })

  it('retries with a fresh key and never marks an item under a missing key', () => {
    const failed = failedRotation({ failedStep: 'announcement' })
    expect(failed.retryUsesAFreshKey).toBe(true)
    expect(failed.itemMarkedWithAnEpochWhoseKeyIsMissing).toBe(false)
    expect(failed.oneMessageWithRetry).toBe(true)
    expect(failed.settingsShowEpochsInUse).toBe(true)
  })
})

describe('rotationAudit', () => {
  it('records the four row kinds with epochs and counts and no key material', () => {
    const audit = rotationAudit()
    expect(audit.rowKinds).toEqual(['decision', 'revocation', 'epochChange', 'reEncryptionBatch'])
    expect(audit.recordsEpochsBeforeAndAfter).toBe(true)
    expect(audit.recordsCounts).toBe(true)
    expect(audit.recordsKeyMaterial).toBe(false)
  })

  it('filters by epoch, survives deletion and stays append only', () => {
    const audit = rotationAudit()
    expect(audit.filterableByEpoch).toBe(true)
    expect(audit.survivesDeletion).toBe(true)
    expect(audit.appendOnly).toBe(true)
  })
})

describe('rotationOwners', () => {
  it('wraps for every owner and the recovery route, and refuses without one', () => {
    const good = rotationOwners({ owners: 2, recoveryRoutePresent: true, invalidatedDevices: 0 })
    expect(good.wrapsForEveryOwner).toBe(true)
    expect(good.refusedWithoutARecoveryRoute).toBe(false)
    const noRecovery = rotationOwners({
      owners: 2,
      recoveryRoutePresent: false,
      invalidatedDevices: 0,
    })
    expect(noRecovery.wrapsForEveryOwner).toBe(false)
    expect(noRecovery.refusedWithoutARecoveryRoute).toBe(true)
  })

  it('removes the departed wrapping and makes an invalidated device re-enrol', () => {
    const owners = rotationOwners({ owners: 3, recoveryRoutePresent: true, invalidatedDevices: 1 })
    expect(owners.removesTheDepartedWrapping).toBe(true)
    expect(owners.invalidatedDeviceMustReEnrolFirst).toBe(true)
    expect(owners.offlineOwnerCatchesUpOnConnect).toBe(true)
    expect(
      rotationOwners({ owners: 3, recoveryRoutePresent: true, invalidatedDevices: 0 })
        .invalidatedDeviceMustReEnrolFirst,
    ).toBe(false)
  })
})
