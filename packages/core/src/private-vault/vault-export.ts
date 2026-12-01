/**
 * Exporting a vault when the person asks (spec 27.66, ENC-650..659).
 *
 * The vault part of an export is decrypted and packed on a device the person
 * holds, because the service cannot read it. The archive is encrypted with a
 * passphrase the product never keeps, delivered by an expiring link and never
 * attached to mail, and it lists the items it could not include. These
 * functions take the device, item and delivery state as input.
 */

export const VAULT_EXPORT_LIMITS = [
  'cannotProduceContentWithoutADeviceHoldingTheKeys',
  'cannotIncludeItemsWhoseKeysWereDestroyed',
  'cannotIncludeContentFromWorkspacesThePersonLeft',
  'cannotProtectAnArchiveAfterItIsDownloaded',
  'cannotRecoverAForgottenPassphrase',
  'cannotProduceAnotherPersonsContentForAnAdmin',
] as const

export const EXPORT_BATCH_SIZE = 50
export const EXPORT_LINK_DAYS = 7
export const EXPORT_LINK_USES = 3
export const EXPORT_REQUEST_DAYS = 30
export const EXPORT_PART_EXPIRY_HOURS = 24

export function vaultExportLimits(): readonly string[] {
  return VAULT_EXPORT_LIMITS
}

/** ENC-650: assembled on a device, in batches. */
export function exportAssembly(input: { items: number; restartedAtBatch: number }): {
  serviceAssemblesMetadata: true
  deviceDecryptsAndPacks: true
  batchSize: number
  passphraseLeavesTheDevice: false
  plaintextLeavesTheDevice: false
  resumableFromTheLastPackedBatch: true
  metadataGeneratedOnce: true
  offeredWithinDays: number
  itemsPacked: number
} {
  return {
    serviceAssemblesMetadata: true,
    deviceDecryptsAndPacks: true,
    batchSize: EXPORT_BATCH_SIZE,
    passphraseLeavesTheDevice: false,
    plaintextLeavesTheDevice: false,
    resumableFromTheLastPackedBatch: true,
    metadataGeneratedOnce: true,
    offeredWithinDays: EXPORT_REQUEST_DAYS,
    itemsPacked: Math.max(0, input.restartedAtBatch) * EXPORT_BATCH_SIZE,
  }
}

/** ENC-651: content, versions and metadata, and no key material. */
export function exportContents(input: { undecryptableItems: number }): {
  holdsContentVersionsAndMetadata: true
  holdsKeyMaterial: false
  holdsAWrappedKey: false
  holdsADeviceRecord: false
  excludesSecretFieldsByDefault: true
  listsUndecryptableItemsByIdAndEpoch: boolean
  manifestHasAHashPerFile: true
} {
  return {
    holdsContentVersionsAndMetadata: true,
    holdsKeyMaterial: false,
    holdsAWrappedKey: false,
    holdsADeviceRecord: false,
    excludesSecretFieldsByDefault: true,
    listsUndecryptableItemsByIdAndEpoch: input.undecryptableItems > 0,
    manifestHasAHashPerFile: true,
  }
}

/** ENC-652: no device, no file. */
export function exportWithoutADevice(input: {
  deviceWithTheKeysAvailable: boolean
  daysWaited: number
}): {
  producesAFile: boolean
  requestStaysOpenDays: number
  serviceDecryptsToFillTheGap: false
  startsWhenADeviceConnectsAndUnlocks: boolean
  closedWithTheDeviceReason: boolean
  offersTheRecoveryRoute: boolean
} {
  const expired = input.daysWaited >= EXPORT_REQUEST_DAYS
  return {
    producesAFile: input.deviceWithTheKeysAvailable,
    requestStaysOpenDays: EXPORT_REQUEST_DAYS,
    serviceDecryptsToFillTheGap: false,
    startsWhenADeviceConnectsAndUnlocks: input.deviceWithTheKeysAvailable,
    closedWithTheDeviceReason: expired && !input.deviceWithTheKeysAvailable,
    offersTheRecoveryRoute: expired && !input.deviceWithTheKeysAvailable,
  }
}

/** ENC-653: parts, a complete manifest, and a resumable state. */
export function interruptedExport(input: { killedBetweenParts: boolean; cancelled: boolean }): {
  keepsAPartOnlyWithItsManifestEntry: true
  resumesFromTheLastCompletePart: boolean
  deliversAPartialArchiveAsComplete: false
  offersAPartialArchive: boolean
  deletesPartsAfterHours: number
  recordsTheCancellation: boolean
} {
  return {
    keepsAPartOnlyWithItsManifestEntry: true,
    resumesFromTheLastCompletePart: input.killedBetweenParts,
    deliversAPartialArchiveAsComplete: false,
    offersAPartialArchive: false,
    deletesPartsAfterHours: EXPORT_PART_EXPIRY_HOURS,
    recordsTheCancellation: input.cancelled,
  }
}

/** ENC-654: a partial export is a choice, and it says so. */
export function partialExport(input: {
  undecryptableItems: number
  decryptableItemsOmitted: number
}): {
  optionShown: boolean
  namesTheCount: boolean
  listsOmittedIdsAndEpochs: boolean
  markedPartialInTheName: boolean
  allowsOmittingDecryptableItems: boolean
  accepted: boolean
  recordedWithCountAndTime: boolean
} {
  const allowed = input.undecryptableItems > 0 && input.decryptableItemsOmitted === 0
  return {
    optionShown: input.undecryptableItems > 0,
    namesTheCount: input.undecryptableItems > 0,
    listsOmittedIdsAndEpochs: allowed,
    markedPartialInTheName: allowed,
    allowsOmittingDecryptableItems: false,
    accepted: allowed,
    recordedWithCountAndTime: allowed,
  }
}

/** ENC-655: a workspace the person left is out of the export. */
export function leftWorkspaceExport(input: { workspaceKeepsTheirOwnItems: boolean }): {
  includesItemsFromALeftWorkspace: boolean
  listsTheirIdsInTheManifest: boolean
  statesTheExclusionInOneLine: true
  readReportIsPartOfTheExport: false
} {
  return {
    includesItemsFromALeftWorkspace: input.workspaceKeepsTheirOwnItems,
    listsTheirIdsInTheManifest: input.workspaceKeepsTheirOwnItems,
    statesTheExclusionInOneLine: true,
    readReportIsPartOfTheExport: false,
  }
}

/** ENC-656: an expiring link with a step up check, never an attachment. */
export function exportDelivery(): {
  linkAvailableDays: number
  linkUses: number
  requiresASignedInSession: true
  requiresAStepUpCheck: true
  attachedToAnEmail: false
  downloadRecordedWithTimeAndDevice: true
  recordCarriesContent: false
  expiredLinkOffersANewRequest: true
} {
  return {
    linkAvailableDays: EXPORT_LINK_DAYS,
    linkUses: EXPORT_LINK_USES,
    requiresASignedInSession: true,
    requiresAStepUpCheck: true,
    attachedToAnEmail: false,
    downloadRecordedWithTimeAndDevice: true,
    recordCarriesContent: false,
    expiredLinkOffersANewRequest: true,
  }
}

/** ENC-657: no admin can export another person's vault. */
export function exportRequestedBySomeoneElse(): {
  adminInitiatedVaultExport: false
  legalRequestProducesMetadataOnly: true
  personNotifiedUnlessTheLawForbidsIt: true
  workspaceExportIncludesPersonalVaultItems: false
  personsOwnExportStillAvailable: true
} {
  return {
    adminInitiatedVaultExport: false,
    legalRequestProducesMetadataOnly: true,
    personNotifiedUnlessTheLawForbidsIt: true,
    workspaceExportIncludesPersonalVaultItems: false,
    personsOwnExportStillAvailable: true,
  }
}

/** ENC-658: the record of an export, without content or the passphrase. */
export function exportRecord(input: { failed: boolean }): {
  fields: readonly string[]
  holdsTitlesOrContent: false
  holdsThePassphrase: false
  readableByThePersonAndAdmins: true
  recordsTheReasonClass: boolean
  keptWithTheAccountAuditRetention: true
} {
  return {
    fields: ['requestedAt', 'itemCounts', 'partCount', 'deliveryTimes', 'expiresAt', 'reasonClass'],
    holdsTitlesOrContent: false,
    holdsThePassphrase: false,
    readableByThePersonAndAdmins: true,
    recordsTheReasonClass: input.failed,
    keptWithTheAccountAuditRetention: true,
  }
}
