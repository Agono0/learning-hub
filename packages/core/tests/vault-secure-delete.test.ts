import { describe, expect, it } from 'vitest'
import {
  SECURE_DELETE_LIMITS,
  SECURE_DELETE_TOMBSTONE_DAYS,
  TRASH_DAYS,
  archivedWorkspace,
  copiesADeleteCannotReach,
  deleteItem,
  deleteOneField,
  deleteVault,
  secureDeleteLimits,
  supportCannotDelete,
  trash,
  typedConfirmation,
  writeAfterADelete,
} from '../src/private-vault'

describe('secure delete limits', () => {
  it('states the six things a delete cannot promise', () => {
    expect(secureDeleteLimits()).toEqual(SECURE_DELETE_LIMITS)
    expect(SECURE_DELETE_LIMITS.length).toBe(6)
    expect(TRASH_DAYS).toBe(30)
    expect(SECURE_DELETE_TOMBSTONE_DAYS).toBe(365)
  })
})

describe('deleteItem', () => {
  it('writes a tombstone and drops the fields', () => {
    const deleted = deleteItem()
    expect(deleted.writesATombstone).toBe(true)
    expect(deleted.dropsTheFieldsFromTheNextPayload).toBe(true)
    expect(deleted.everySyncedDeviceDropsItsCopy).toBe(true)
    expect(deleted.aDeviceThatNeverSyncsKeepsItsCopy).toBe(true)
    expect(deleted.recordsTheEventWithoutValues).toBe(true)
  })
})

describe('typedConfirmation', () => {
  it('needs typing only when another device has the item', () => {
    const many = typedConfirmation({
      typedName: 'wrong',
      itemName: 'Passport',
      otherSyncedDevices: 2,
    })
    expect(many.needsTyping).toBe(true)
    expect(many.blocksOnAMismatch).toBe(true)
    expect(many.namesTheDeviceCount).toBe(true)
    expect(many.storesTheTypedName).toBe(false)
    const single = typedConfirmation({
      typedName: 'anything',
      itemName: 'Passport',
      otherSyncedDevices: 0,
    })
    expect(single.needsTyping).toBe(false)
    expect(single.blocksOnAMismatch).toBe(false)
    const right = typedConfirmation({
      typedName: 'Passport',
      itemName: 'Passport',
      otherSyncedDevices: 1,
    })
    expect(right.blocksOnAMismatch).toBe(false)
  })
})

describe('trash', () => {
  it('restores within thirty days and not after', () => {
    expect(trash({ daysSinceDelete: 10, emptiedEarly: false }).restoreWorks).toBe(true)
    expect(trash({ daysSinceDelete: TRASH_DAYS + 1, emptiedEarly: false }).restoreWorks).toBe(false)
    expect(trash({ daysSinceDelete: 1, emptiedEarly: true }).restoreWorks).toBe(false)
    const held = trash({ daysSinceDelete: 2, emptiedEarly: false })
    expect(held.holdsTheItemForDays).toBe(TRASH_DAYS)
    expect(held.readableByAdmins).toBe(true)
    expect(held.encryptedUnderTheVaultKey).toBe(true)
    expect(held.emptyingEarlyNeedsTyping).toBe(true)
  })
})

describe('deleteOneField', () => {
  it('increments the version and is not trashable', () => {
    const field = deleteOneField()
    expect(field.incrementsTheVersion).toBe(true)
    expect(field.aStaleWriteBecomesAConflict).toBe(true)
    expect(field.theTrashHoldsIt).toBe(false)
    expect(field.undoIsTypingItAgain).toBe(true)
    expect(field.recordedWithTheFieldName).toBe(true)
  })
})

describe('writeAfterADelete', () => {
  it('refuses a write from a device that missed the delete', () => {
    const stale = writeAfterADelete({ deviceLastSyncBeforeTheDelete: true })
    expect(stale.refused).toBe(true)
    expect(stale.reportsAConflict).toBe(true)
    expect(stale.offersACopyAsANewItem).toBe(true)
    expect(stale.resurrectsTheItem).toBe(false)
    expect(stale.tombstoneDays).toBe(SECURE_DELETE_TOMBSTONE_DAYS)
    expect(writeAfterADelete({ deviceLastSyncBeforeTheDelete: false }).refused).toBe(false)
  })
})

describe('copiesADeleteCannotReach', () => {
  it('lists five copies and admits three have no answer', () => {
    const copies = copiesADeleteCannotReach()
    expect(copies.list.length).toBe(5)
    expect(copies.entriesWithNoAnswer).toBe(3)
    expect(copies.appearsInTheConfirmation).toBe(true)
    expect(copies.list).toContain('a printed sheet')
  })
})

describe('deleteVault', () => {
  it('needs an unlock and the typed vault name', () => {
    expect(deleteVault({ unlocked: false, nameTyped: 'Work', vaultName: 'Work' }).allowed).toBe(
      false,
    )
    expect(deleteVault({ unlocked: true, nameTyped: 'work', vaultName: 'Work' }).allowed).toBe(
      false,
    )
    const allowed = deleteVault({ unlocked: true, nameTyped: 'Work', vaultName: 'Work' })
    expect(allowed.allowed).toBe(true)
    expect(allowed.removesTheKeyRecords).toBe(true)
    expect(allowed.touchesOtherVaults).toBe(false)
    expect(allowed.tellsWorkspacesWithARecoveryShare).toBe(true)
    expect(allowed.recordsOneAuditLinePerWorkspace).toBe(true)
  })
})

describe('supportCannotDelete', () => {
  it('has no delete path and no writes', () => {
    const support = supportCannotDelete()
    expect(support.holdsADeleteGrant).toBe(false)
    expect(support.canFindTheAction).toBe(true)
    expect(support.canPerformIt).toBe(false)
    expect(support.aSupportSessionWrites).toBe(false)
  })
})

describe('archivedWorkspace', () => {
  it('lets an owner delete and refuses a restore', () => {
    const own = archivedWorkspace({ ownItem: true })
    expect(own.ownItemDeleteAllowed).toBe(true)
    expect(own.adminBulkDeleteRefused).toBe(true)
    expect(own.trashStillWorks).toBe(true)
    expect(own.restoreRefused).toBe(true)
    expect(own.auditLineWritten).toBe(true)
    expect(archivedWorkspace({ ownItem: false }).ownItemDeleteAllowed).toBe(false)
  })
})
