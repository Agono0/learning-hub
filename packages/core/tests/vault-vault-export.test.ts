import { describe, expect, it } from 'vitest'
import {
  EXPORT_BATCH_SIZE,
  EXPORT_LINK_DAYS,
  EXPORT_LINK_USES,
  EXPORT_PART_EXPIRY_HOURS,
  EXPORT_REQUEST_DAYS,
  VAULT_EXPORT_LIMITS,
  exportAssembly,
  exportContents,
  exportDelivery,
  exportRecord,
  exportRequestedBySomeoneElse,
  exportWithoutADevice,
  interruptedExport,
  leftWorkspaceExport,
  partialExport,
  vaultExportLimits,
} from '../src/private-vault/vault-export'

describe('vault export limits', () => {
  it('states the six things a vault export cannot promise', () => {
    expect(vaultExportLimits()).toEqual(VAULT_EXPORT_LIMITS)
    expect(VAULT_EXPORT_LIMITS.length).toBe(6)
    expect(VAULT_EXPORT_LIMITS).toContain('cannotRecoverAForgottenPassphrase')
  })

  it('returns the same list on every call', () => {
    expect(vaultExportLimits()).toBe(VAULT_EXPORT_LIMITS)
  })
})

describe('exportAssembly', () => {
  it('packs on the device in batches of fifty and keeps the passphrase there', () => {
    const assembly = exportAssembly({ items: 300, restartedAtBatch: 2 })
    expect(EXPORT_BATCH_SIZE).toBe(50)
    expect(assembly.batchSize).toBe(50)
    expect(assembly.itemsPacked).toBe(100)
    expect(assembly.passphraseLeavesTheDevice).toBe(false)
    expect(assembly.plaintextLeavesTheDevice).toBe(false)
  })

  it('generates the metadata once and offers the export within thirty days', () => {
    const assembly = exportAssembly({ items: 10, restartedAtBatch: 0 })
    expect(assembly.metadataGeneratedOnce).toBe(true)
    expect(assembly.resumableFromTheLastPackedBatch).toBe(true)
    expect(EXPORT_REQUEST_DAYS).toBe(30)
    expect(assembly.offeredWithinDays).toBe(30)
  })
})

describe('exportContents', () => {
  it('holds content and versions and never key material', () => {
    const contents = exportContents({ undecryptableItems: 2 })
    expect(contents.holdsContentVersionsAndMetadata).toBe(true)
    expect(contents.holdsKeyMaterial).toBe(false)
    expect(contents.holdsAWrappedKey).toBe(false)
    expect(contents.holdsADeviceRecord).toBe(false)
  })

  it('lists what it could not decrypt and carries a manifest hash per file', () => {
    expect(exportContents({ undecryptableItems: 2 }).listsUndecryptableItemsByIdAndEpoch).toBe(true)
    expect(exportContents({ undecryptableItems: 0 }).listsUndecryptableItemsByIdAndEpoch).toBe(
      false,
    )
    expect(exportContents({ undecryptableItems: 0 }).manifestHasAHashPerFile).toBe(true)
    expect(exportContents({ undecryptableItems: 0 }).excludesSecretFieldsByDefault).toBe(true)
  })
})

describe('exportWithoutADevice', () => {
  it('produces no file without a device holding the keys', () => {
    const waiting = exportWithoutADevice({ deviceWithTheKeysAvailable: false, daysWaited: 3 })
    expect(waiting.producesAFile).toBe(false)
    expect(waiting.serviceDecryptsToFillTheGap).toBe(false)
    expect(waiting.requestStaysOpenDays).toBe(30)
  })

  it('closes the request after thirty days and offers the recovery route', () => {
    const expired = exportWithoutADevice({ deviceWithTheKeysAvailable: false, daysWaited: 30 })
    expect(expired.closedWithTheDeviceReason).toBe(true)
    expect(expired.offersTheRecoveryRoute).toBe(true)
    expect(
      exportWithoutADevice({ deviceWithTheKeysAvailable: true, daysWaited: 3 }).producesAFile,
    ).toBe(true)
  })
})

describe('interruptedExport', () => {
  it('resumes from the last complete part and offers no partial archive', () => {
    const interrupted = interruptedExport({ killedBetweenParts: true, cancelled: false })
    expect(interrupted.resumesFromTheLastCompletePart).toBe(true)
    expect(interrupted.offersAPartialArchive).toBe(false)
    expect(interrupted.deliversAPartialArchiveAsComplete).toBe(false)
  })

  it('deletes parts after a cancellation and records it', () => {
    const cancelled = interruptedExport({ killedBetweenParts: false, cancelled: true })
    expect(EXPORT_PART_EXPIRY_HOURS).toBe(24)
    expect(cancelled.deletesPartsAfterHours).toBe(24)
    expect(cancelled.recordsTheCancellation).toBe(true)
    expect(cancelled.keepsAPartOnlyWithItsManifestEntry).toBe(true)
  })
})

describe('partialExport', () => {
  it('offers the choice only when something cannot be decrypted', () => {
    expect(partialExport({ undecryptableItems: 0, decryptableItemsOmitted: 0 }).optionShown).toBe(
      false,
    )
    const offered = partialExport({ undecryptableItems: 4, decryptableItemsOmitted: 0 })
    expect(offered.optionShown).toBe(true)
    expect(offered.namesTheCount).toBe(true)
    expect(offered.accepted).toBe(true)
  })

  it('marks the archive partial and refuses to omit decryptable items', () => {
    const offered = partialExport({ undecryptableItems: 4, decryptableItemsOmitted: 0 })
    expect(offered.markedPartialInTheName).toBe(true)
    expect(offered.listsOmittedIdsAndEpochs).toBe(true)
    expect(offered.allowsOmittingDecryptableItems).toBe(false)
    const silent = partialExport({ undecryptableItems: 4, decryptableItemsOmitted: 2 })
    expect(silent.accepted).toBe(false)
    expect(silent.markedPartialInTheName).toBe(false)
  })
})

describe('leftWorkspaceExport', () => {
  it('excludes a workspace the person left unless it keeps their items', () => {
    expect(
      leftWorkspaceExport({ workspaceKeepsTheirOwnItems: false }).includesItemsFromALeftWorkspace,
    ).toBe(false)
    expect(
      leftWorkspaceExport({ workspaceKeepsTheirOwnItems: true }).includesItemsFromALeftWorkspace,
    ).toBe(true)
    expect(
      leftWorkspaceExport({ workspaceKeepsTheirOwnItems: false }).statesTheExclusionInOneLine,
    ).toBe(true)
  })

  it('never folds a read report into the export', () => {
    expect(
      leftWorkspaceExport({ workspaceKeepsTheirOwnItems: true }).readReportIsPartOfTheExport,
    ).toBe(false)
  })
})

describe('exportDelivery', () => {
  it('gives a seven day link for three uses with a step up check', () => {
    const delivery = exportDelivery()
    expect(EXPORT_LINK_DAYS).toBe(7)
    expect(EXPORT_LINK_USES).toBe(3)
    expect(delivery.linkAvailableDays).toBe(7)
    expect(delivery.linkUses).toBe(3)
    expect(delivery.requiresAStepUpCheck).toBe(true)
    expect(delivery.requiresASignedInSession).toBe(true)
  })

  it('never attaches the archive to mail and records the download without content', () => {
    const delivery = exportDelivery()
    expect(delivery.attachedToAnEmail).toBe(false)
    expect(delivery.downloadRecordedWithTimeAndDevice).toBe(true)
    expect(delivery.recordCarriesContent).toBe(false)
    expect(delivery.expiredLinkOffersANewRequest).toBe(true)
  })
})

describe('exportRequestedBySomeoneElse', () => {
  it('gives no admin route to another persons vault', () => {
    const request = exportRequestedBySomeoneElse()
    expect(request.adminInitiatedVaultExport).toBe(false)
    expect(request.legalRequestProducesMetadataOnly).toBe(true)
    expect(request.workspaceExportIncludesPersonalVaultItems).toBe(false)
    expect(request.personsOwnExportStillAvailable).toBe(true)
  })
})

describe('exportRecord', () => {
  it('records counts and times and never content or the passphrase', () => {
    const record = exportRecord({ failed: true })
    expect(record.fields).toContain('itemCounts')
    expect(record.holdsTitlesOrContent).toBe(false)
    expect(record.holdsThePassphrase).toBe(false)
    expect(record.recordsTheReasonClass).toBe(true)
    expect(exportRecord({ failed: false }).recordsTheReasonClass).toBe(false)
  })
})
