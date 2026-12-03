import { describe, expect, it } from 'vitest'
import {
  EXPIRY_CHOICES_HOURS,
  ONE_TIME_SECRET_LIMITS,
  READ_LIMIT_CHOICES,
  creatorViewAfterRead,
  firstOpenSecret,
  oneTimeSecret,
  oneTimeSecretLimits,
  secretAcrossDevices,
  secretAuditRow,
  secretExpiry,
  secretInArchivedWorkspace,
  secretLink,
  secretReaderWithoutAccount,
} from '../src/private-vault'

describe('one time secret limits', () => {
  it('states the six things a one time link cannot promise', () => {
    expect(oneTimeSecretLimits()).toEqual(ONE_TIME_SECRET_LIMITS)
    expect(ONE_TIME_SECRET_LIMITS.length).toBe(6)
    expect(ONE_TIME_SECRET_LIMITS).toContain('cannotTellTheCreatorWhoReadIt')
  })

  it('returns the same list on every call', () => {
    expect(oneTimeSecretLimits()).toBe(ONE_TIME_SECRET_LIMITS)
  })
})

describe('oneTimeSecret', () => {
  it('offers one, three or unlimited reads and keeps its own item key', () => {
    const secret = oneTimeSecret({ readLimit: 1, named: true })
    expect(READ_LIMIT_CHOICES).toEqual([1, 3, 'unlimited'])
    expect(secret.readLimitChoices).toEqual([1, 3, 'unlimited'])
    expect(secret.ownItemKey).toBe(true)
    expect(secret.readLimitStoredInTheHeader).toBe(true)
  })

  it('is not searchable, not in a snippet and not shared with a group', () => {
    const secret = oneTimeSecret({ readLimit: 3, named: false })
    expect(secret.searchable).toBe(false)
    expect(secret.appearsInASnippet).toBe(false)
    expect(secret.shareableWithAGroup).toBe(false)
    expect(secret.countedOnTheService).toBe(true)
  })

  it('shows a placeholder name until the creator names it', () => {
    expect(oneTimeSecret({ readLimit: 1, named: false }).placeholderName).toBe(true)
    expect(oneTimeSecret({ readLimit: 1, named: false }).listedByTitle).toBe(false)
    expect(oneTimeSecret({ readLimit: 1, named: true }).listedByTitle).toBe(true)
  })
})

describe('secretLink', () => {
  it('keeps the fragment off the service and shows the link once', () => {
    const link = secretLink({ expiryHours: 24, revoked: false })
    expect(link.fragmentNeverSentToTheService).toBe(true)
    expect(link.fragmentHoldsTheWrappedKey).toBe(true)
    expect(link.shownOnce).toBe(true)
    expect(link.storedInHistoryActivityOrAudit).toBe(false)
  })

  it('offers one hour, one day and seven days with one day as the default', () => {
    expect(EXPIRY_CHOICES_HOURS).toEqual([1, 24, 168])
    expect(secretLink({ expiryHours: 24, revoked: false }).expiryChoices).toEqual([1, 24, 168])
  })

  it('makes the fragment useless once the link is revoked', () => {
    expect(secretLink({ expiryHours: 24, revoked: true }).fragmentUselessAfterRevocation).toBe(true)
    expect(secretLink({ expiryHours: 24, revoked: false }).fragmentUselessAfterRevocation).toBe(
      false,
    )
  })
})

describe('firstOpenSecret', () => {
  it('shows a button rather than the secret before the read is counted', () => {
    const open = firstOpenSecret({ readsUsed: 0, readLimit: 1, buttonPressed: false })
    expect(open.showsAButtonNotTheSecret).toBe(true)
    expect(open.consumesARead).toBe(false)
    expect(open.readsRemaining).toBe(1)
    expect(open.countIncrementedBeforeDecryption).toBe(true)
  })

  it('counts the read when the button is pressed and reports what is left', () => {
    const open = firstOpenSecret({ readsUsed: 0, readLimit: 3, buttonPressed: true })
    expect(open.consumesARead).toBe(true)
    expect(open.readsRemaining).toBe(2)
    expect(
      firstOpenSecret({ readsUsed: 0, readLimit: 'unlimited', buttonPressed: true }).readsRemaining,
    ).toBe('unlimited')
  })

  it('never lets the secret survive a reload', () => {
    expect(
      firstOpenSecret({ readsUsed: 0, readLimit: 1, buttonPressed: true }).secretSurvivesAReload,
    ).toBe(false)
  })
})

describe('secretReaderWithoutAccount', () => {
  it('needs no account and records no reader identity', () => {
    const reader = secretReaderWithoutAccount()
    expect(reader.accountRequired).toBe(false)
    expect(reader.recordsAReaderIdentity).toBe(false)
    expect(reader.recordsTheReadTimeAndCount).toBe(true)
    expect(reader.linkedToASignedInReadersAccount).toBe(false)
  })

  it('behaves the same for everyone so an address cannot be probed', () => {
    expect(secretReaderWithoutAccount().sameBehaviourForEveryone).toBe(true)
    expect(secretReaderWithoutAccount().creatorSeesTheTimeNotTheName).toBe(true)
  })
})

describe('secretExpiry', () => {
  it('refuses a read after expiry and deletes rather than locks', () => {
    const expired = secretExpiry({ hoursUntilExpiry: 0, read: true })
    expect(expired.expired).toBe(true)
    expect(expired.readRefused).toBe(true)
    expect(expired.keepsContentAfterExpiry).toBe(false)
    expect(expired.deletionJobWithinMinutes).toBe(5)
  })

  it('offers no extension and says when it expired once', () => {
    const live = secretExpiry({ hoursUntilExpiry: 5, read: true })
    expect(live.expired).toBe(false)
    expect(live.readRefused).toBe(false)
    expect(live.extensionOffered).toBe(false)
    expect(live.noticeCarriesTheReadCount).toBe(true)
  })
})

describe('creatorViewAfterRead', () => {
  it('refuses the creator after the limit with the same refusal a reader sees', () => {
    const used = creatorViewAfterRead({ readsUsed: 1, readLimit: 1, isWorkspaceAdmin: false })
    expect(used.creatorRefused).toBe(true)
    expect(used.refusalMatchesTheReadersRefusal).toBe(true)
    expect(
      creatorViewAfterRead({ readsUsed: 0, readLimit: 1, isWorkspaceAdmin: false }).creatorRefused,
    ).toBe(false)
  })

  it('never lets an admin read the secret and never keeps a copy for reuse', () => {
    const admin = creatorViewAfterRead({ readsUsed: 0, readLimit: 3, isWorkspaceAdmin: true })
    expect(admin.adminCanReadTheSecret).toBe(false)
    expect(admin.adminReadRefused).toBe(true)
    expect(admin.canRecreateWithoutRetyping).toBe(false)
    expect(admin.canDeleteAtAnyTime).toBe(true)
  })
})

describe('secretAcrossDevices', () => {
  it('needs an unlocked vault and a reachable service to create one', () => {
    expect(secretAcrossDevices({ vaultUnlocked: true, serviceReachable: true }).linkShown).toBe(
      true,
    )
    expect(secretAcrossDevices({ vaultUnlocked: false, serviceReachable: true }).linkShown).toBe(
      false,
    )
    expect(secretAcrossDevices({ vaultUnlocked: true, serviceReachable: false }).linkShown).toBe(
      false,
    )
  })

  it('reads without an unlock and keeps no fragment on the device', () => {
    const device = secretAcrossDevices({ vaultUnlocked: false, serviceReachable: true })
    expect(device.readingNeedsNoUnlock).toBe(true)
    expect(device.deviceKeepsTheFragmentAfterTheScreenCloses).toBe(false)
    expect(device.canCreateOffline).toBe(false)
    expect(device.readerNeedsVaultSupport).toBe(false)
  })
})

describe('secretInArchivedWorkspace', () => {
  it('keeps an archived secret only until it expires', () => {
    const archived = secretInArchivedWorkspace({ workspaceArchived: true, expired: false })
    expect(archived.keptUntilExpiryOnly).toBe(true)
    expect(archived.restored).toBe(true)
    expect(archived.deletedWithTheWorkspace).toBe(false)
    expect(secretInArchivedWorkspace({ workspaceArchived: true, expired: true }).restored).toBe(
      false,
    )
  })

  it('deletes every secret with the workspace and records only the count', () => {
    const deleted = secretInArchivedWorkspace({ workspaceArchived: false, expired: false })
    expect(deleted.deletedWithTheWorkspace).toBe(true)
    expect(deleted.deletionRecordCarriesTheCountOnly).toBe(true)
    expect(deleted.legalHoldPreventsDeletion).toBe(true)
  })
})

describe('secretAuditRow', () => {
  it('records the actor on creation and the count on a read', () => {
    expect(secretAuditRow({ event: 'created' }).recordsTheActor).toBe(true)
    expect(secretAuditRow({ event: 'read' }).recordsTheActor).toBe(false)
    expect(secretAuditRow({ event: 'read' }).recordsTheCount).toBe(true)
  })

  it('never records the fragment, the secret text or the placeholder name', () => {
    const row = secretAuditRow({ event: 'expired' })
    expect(row.recordsTheFragment).toBe(false)
    expect(row.recordsTheSecretText).toBe(false)
    expect(row.recordsThePlaceholderName).toBe(false)
    expect(row.visibleWithoutTheItemTitle).toBe(true)
  })
})
