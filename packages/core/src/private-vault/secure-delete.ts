/**
 * Destroying a secret for good (spec 27.93, ENC-920..929).
 *
 * A delete removes the item from the current payload and leaves a tombstone so a
 * stale device cannot resurrect it. It reaches the vault and not the world, and
 * the list of copies it cannot reach is stated before the action.
 */

export const SECURE_DELETE_LIMITS = [
  'cannotReachACopyPastedElsewhereAPrintOrAnExport',
  'cannotReachAFolderCopyBeforeItsNextSync',
  'cannotMakeACiphertextCopyUnreadableToSomeoneWhoKeptTheKey',
  'cannotUndoADeleteAfterTheTrashWindow',
  'cannotDeleteASingleFieldThroughTheTrash',
  'cannotBePerformedBySupportOnAPersonsBehalf',
] as const

export const TRASH_DAYS = 30
export const SECURE_DELETE_TOMBSTONE_DAYS = 365

export function secureDeleteLimits(): readonly string[] {
  return SECURE_DELETE_LIMITS
}

/** ENC-920: a delete removes the secret from the current state. */
export function deleteItem(): {
  writesATombstone: true
  dropsTheFieldsFromTheNextPayload: true
  everySyncedDeviceDropsItsCopy: true
  aDeviceThatNeverSyncsKeepsItsCopy: true
  recordsTheEventWithoutValues: true
} {
  return {
    writesATombstone: true,
    dropsTheFieldsFromTheNextPayload: true,
    everySyncedDeviceDropsItsCopy: true,
    aDeviceThatNeverSyncsKeepsItsCopy: true,
    recordsTheEventWithoutValues: true,
  }
}

/** ENC-921: a delete that a person confirms by typing. */
export function typedConfirmation(input: {
  typedName: string
  itemName: string
  otherSyncedDevices: number
}): {
  needsTyping: boolean
  blocksOnAMismatch: boolean
  namesTheDeviceCount: boolean
  storesTheTypedName: false
} {
  const needsTyping = input.otherSyncedDevices > 0
  return {
    needsTyping,
    blocksOnAMismatch: needsTyping && input.typedName !== input.itemName,
    namesTheDeviceCount: needsTyping,
    storesTheTypedName: false,
  }
}

/** ENC-922: an undo window for a delete. */
export function trash(input: { daysSinceDelete: number; emptiedEarly: boolean }): {
  holdsTheItemForDays: number
  readableByAdmins: true
  restoreWorks: boolean
  encryptedUnderTheVaultKey: true
  emptyingEarlyNeedsTyping: true
} {
  const within = input.daysSinceDelete <= TRASH_DAYS && !input.emptiedEarly
  return {
    holdsTheItemForDays: TRASH_DAYS,
    readableByAdmins: true,
    restoreWorks: within,
    encryptedUnderTheVaultKey: true,
    emptyingEarlyNeedsTyping: true,
  }
}

/** ENC-923: a delete of a single field. */
export function deleteOneField(): {
  incrementsTheVersion: true
  aStaleWriteBecomesAConflict: true
  theTrashHoldsIt: false
  undoIsTypingItAgain: true
  recordedWithTheFieldName: true
} {
  return {
    incrementsTheVersion: true,
    aStaleWriteBecomesAConflict: true,
    theTrashHoldsIt: false,
    undoIsTypingItAgain: true,
    recordedWithTheFieldName: true,
  }
}

/** ENC-924: a delete that another device undoes by writing. */
export function writeAfterADelete(input: { deviceLastSyncBeforeTheDelete: boolean }): {
  refused: boolean
  reportsAConflict: boolean
  offersACopyAsANewItem: boolean
  resurrectsTheItem: false
  tombstoneDays: number
} {
  return {
    refused: input.deviceLastSyncBeforeTheDelete,
    reportsAConflict: input.deviceLastSyncBeforeTheDelete,
    offersACopyAsANewItem: input.deviceLastSyncBeforeTheDelete,
    resurrectsTheItem: false,
    tombstoneDays: SECURE_DELETE_TOMBSTONE_DAYS,
  }
}

/** ENC-925: the copies a delete cannot reach. */
export function copiesADeleteCannotReach(): {
  list: readonly string[]
  entriesWithNoAnswer: number
  appearsInTheConfirmation: true
} {
  return {
    list: [
      'a copy pasted into another app',
      'a printed sheet',
      'an exported file',
      'a folder copy not yet synced',
      'a device that has not synced',
    ],
    entriesWithNoAnswer: 3,
    appearsInTheConfirmation: true,
  }
}

/** ENC-926: a delete of a whole vault. */
export function deleteVault(input: { unlocked: boolean; nameTyped: string; vaultName: string }): {
  allowed: boolean
  removesTheKeyRecords: true
  touchesOtherVaults: false
  tellsWorkspacesWithARecoveryShare: true
  recordsOneAuditLinePerWorkspace: true
} {
  return {
    allowed: input.unlocked && input.nameTyped === input.vaultName,
    removesTheKeyRecords: true,
    touchesOtherVaults: false,
    tellsWorkspacesWithARecoveryShare: true,
    recordsOneAuditLinePerWorkspace: true,
  }
}

/** ENC-927: a delete that a person asks for by support. */
export function supportCannotDelete(): {
  holdsADeleteGrant: false
  canFindTheAction: true
  canPerformIt: false
  aSupportSessionWrites: false
} {
  return {
    holdsADeleteGrant: false,
    canFindTheAction: true,
    canPerformIt: false,
    aSupportSessionWrites: false,
  }
}

/** ENC-928: a delete in an archived workspace. */
export function archivedWorkspace(input: { ownItem: boolean }): {
  ownItemDeleteAllowed: boolean
  adminBulkDeleteRefused: true
  trashStillWorks: true
  restoreRefused: true
  auditLineWritten: true
} {
  return {
    ownItemDeleteAllowed: input.ownItem,
    adminBulkDeleteRefused: true,
    trashStillWorks: true,
    restoreRefused: true,
    auditLineWritten: true,
  }
}
