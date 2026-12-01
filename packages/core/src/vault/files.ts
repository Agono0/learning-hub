/**
 * A file held in the vault (spec 27.96, ENC-950..959).
 *
 * A file is encrypted under the vault key before it leaves the device, written in
 * chunks with a stated maximum, and stored with a size the server can see. A
 * download writes a plain file, and the item says so first.
 */

export const VAULT_FILE_LIMITS = [
  'cannotProtectADownloadedFileOnADevice',
  'cannotStripOrHideTheMetadataInsideAFile',
  'cannotKeepTheFilesSizeAndWriteTimesFromTheServer',
  'cannotRepairADamagedCiphertextChunk',
  'cannotReachACopyInABackupTheProductDoesNotControl',
  'cannotPreviewEveryType',
] as const

export const MAX_FILE_BYTES = 25 * 1024 * 1024

export function vaultFileLimits(): readonly string[] {
  return VAULT_FILE_LIMITS
}

/** ENC-950: a file is encrypted like the rest of the payload. */
export function storedFile(): {
  encryptedUnderTheVaultKey: true
  plainFileNameStored: false
  theSizeIsVisible: true
  theTypeIsInsideTheEncryptedHeader: true
  writtenInChunks: true
} {
  return {
    encryptedUnderTheVaultKey: true,
    plainFileNameStored: false,
    theSizeIsVisible: true,
    theTypeIsInsideTheEncryptedHeader: true,
    writtenInChunks: true,
  }
}

/** ENC-951: a file that is too large. */
export function tooLarge(input: { bytes: number; workspaceMaxBytes: number | null }): {
  refused: boolean
  maxBytes: number
  refusedBeforeAnyChunk: boolean
  namesTheSizeAndTheMax: boolean
  theRefusalIsPerFile: true
} {
  const max =
    input.workspaceMaxBytes === null
      ? MAX_FILE_BYTES
      : Math.min(MAX_FILE_BYTES, input.workspaceMaxBytes)
  return {
    refused: input.bytes > max,
    maxBytes: max,
    refusedBeforeAnyChunk: input.bytes > max,
    namesTheSizeAndTheMax: input.bytes > max,
    theRefusalIsPerFile: true,
  }
}

/** ENC-952: a file whose type the product cannot show. */
export function unknownType(input: { renderedType: boolean }): {
  offersADownload: boolean
  offersAPreview: boolean
  saysADownloadLeavesTheVault: true
  sendsBytesToARenderingService: false
  theTypeComesFromTheEncryptedHeader: true
} {
  return {
    offersADownload: !input.renderedType,
    offersAPreview: input.renderedType,
    saysADownloadLeavesTheVault: true,
    sendsBytesToARenderingService: false,
    theTypeComesFromTheEncryptedHeader: true,
  }
}

/** ENC-953: a file with metadata inside it. */
export function fileMetadata(): {
  stripsMetadata: false
  storedBytesEqualUploadedBytes: true
  saysAFileCanCarryItsOwnMetadata: true
  offersAStripAction: false
} {
  return {
    stripsMetadata: false,
    storedBytesEqualUploadedBytes: true,
    saysAFileCanCarryItsOwnMetadata: true,
    offersAStripAction: false,
  }
}

/** ENC-954: a file that a person replaces. */
export function replacedFile(input: { versions: number }): {
  versions: number
  keepsTheOldVersion: true
  incrementsTheItemVersion: true
  showsSizeAndTimePerVersion: true
  oldVersionCanBeRemoved: true
} {
  return {
    versions: input.versions,
    keepsTheOldVersion: true,
    incrementsTheItemVersion: true,
    showsSizeAndTimePerVersion: true,
    oldVersionCanBeRemoved: true,
  }
}

/** ENC-955: what a download leaves behind. */
export function download(input: { sharedSettingOn: boolean }): {
  writesAPlainFile: true
  saysItIsUnprotectedFirst: true
  recordsAnEvent: true
  keepsACopyInProductStorage: false
  showsTheSharedSettingLineFirst: boolean
} {
  return {
    writesAPlainFile: true,
    saysItIsUnprotectedFirst: true,
    recordsAnEvent: true,
    keepsACopyInProductStorage: false,
    showsTheSharedSettingLineFirst: input.sharedSettingOn,
  }
}

/** ENC-956: a file that a person shares outside the workspace. */
export function fileShare(): {
  hasItsOwnShareAction: false
  theItemsGrantsGovernIt: true
  anExpiringLinkTakesTheFileWithIt: true
  aGuestWithAnItemGrantCanDownload: true
} {
  return {
    hasItsOwnShareAction: false,
    theItemsGrantsGovernIt: true,
    anExpiringLinkTakesTheFileWithIt: true,
    aGuestWithAnItemGrantCanDownload: true,
  }
}

/** ENC-957: a file that fails its integrity check. */
export function failedChunk(input: { failures: number }): {
  refused: boolean
  namesTheFileAndPosition: true
  showsAPartialFile: false
  offersARetry: true
  markedDamagedAtFailures: number
} {
  return {
    refused: true,
    namesTheFileAndPosition: true,
    showsAPartialFile: false,
    offersARetry: true,
    markedDamagedAtFailures: input.failures >= 2 ? 2 : Number.POSITIVE_INFINITY,
  }
}

/** ENC-958: a file in an item that is deleted. */
export function filesInADeletedItem(input: { restored: boolean }): {
  writesTombstonesForFiles: true
  restoreBringsTheFilesBack: boolean
  emptyingTheTrashRemovesTheCiphertext: true
  showsTheFileCountOnTheConfirmation: true
} {
  return {
    writesTombstonesForFiles: true,
    restoreBringsTheFilesBack: input.restored,
    emptyingTheTrashRemovesTheCiphertext: true,
    showsTheFileCountOnTheConfirmation: true,
  }
}
