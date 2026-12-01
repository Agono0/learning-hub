import { describe, expect, it } from 'vitest'
import {
  MAX_FILE_BYTES,
  VAULT_FILE_LIMITS,
  download,
  failedChunk,
  fileMetadata,
  fileShare,
  filesInADeletedItem,
  replacedFile,
  storedFile,
  tooLarge,
  unknownType,
  vaultFileLimits,
} from '../src/vault'

describe('vault file limits', () => {
  it('states the six things a vault file cannot promise', () => {
    expect(vaultFileLimits()).toEqual(VAULT_FILE_LIMITS)
    expect(VAULT_FILE_LIMITS.length).toBe(6)
    expect(MAX_FILE_BYTES).toBe(26214400)
  })
})

describe('storedFile', () => {
  it('stores ciphertext with no plain name and a visible size', () => {
    const file = storedFile()
    expect(file.encryptedUnderTheVaultKey).toBe(true)
    expect(file.plainFileNameStored).toBe(false)
    expect(file.theSizeIsVisible).toBe(true)
    expect(file.theTypeIsInsideTheEncryptedHeader).toBe(true)
    expect(file.writtenInChunks).toBe(true)
  })
})

describe('tooLarge', () => {
  it('refuses above the maximum before any chunk', () => {
    const refused = tooLarge({ bytes: MAX_FILE_BYTES + 1, workspaceMaxBytes: null })
    expect(refused.refused).toBe(true)
    expect(refused.maxBytes).toBe(MAX_FILE_BYTES)
    expect(refused.refusedBeforeAnyChunk).toBe(true)
    expect(refused.namesTheSizeAndTheMax).toBe(true)
    expect(refused.theRefusalIsPerFile).toBe(true)
    expect(tooLarge({ bytes: 1000, workspaceMaxBytes: null }).refused).toBe(false)
  })

  it('uses a lower workspace maximum', () => {
    const lower = tooLarge({ bytes: 2000, workspaceMaxBytes: 1000 })
    expect(lower.refused).toBe(true)
    expect(lower.maxBytes).toBe(1000)
  })
})

describe('unknownType', () => {
  it('offers a download and no preview for an unknown type', () => {
    const unknown = unknownType({ renderedType: false })
    expect(unknown.offersADownload).toBe(true)
    expect(unknown.offersAPreview).toBe(false)
    expect(unknown.saysADownloadLeavesTheVault).toBe(true)
    expect(unknown.sendsBytesToARenderingService).toBe(false)
    expect(unknown.theTypeComesFromTheEncryptedHeader).toBe(true)
    expect(unknownType({ renderedType: true }).offersAPreview).toBe(true)
  })
})

describe('fileMetadata', () => {
  it('never strips metadata and stores the bytes as uploaded', () => {
    const metadata = fileMetadata()
    expect(metadata.stripsMetadata).toBe(false)
    expect(metadata.storedBytesEqualUploadedBytes).toBe(true)
    expect(metadata.saysAFileCanCarryItsOwnMetadata).toBe(true)
    expect(metadata.offersAStripAction).toBe(false)
  })
})

describe('replacedFile', () => {
  it('keeps both versions and can remove the old one', () => {
    const replaced = replacedFile({ versions: 2 })
    expect(replaced.versions).toBe(2)
    expect(replaced.keepsTheOldVersion).toBe(true)
    expect(replaced.incrementsTheItemVersion).toBe(true)
    expect(replaced.showsSizeAndTimePerVersion).toBe(true)
    expect(replaced.oldVersionCanBeRemoved).toBe(true)
  })
})

describe('download', () => {
  it('writes a plain file after saying so and records an event', () => {
    const plain = download({ sharedSettingOn: false })
    expect(plain.writesAPlainFile).toBe(true)
    expect(plain.saysItIsUnprotectedFirst).toBe(true)
    expect(plain.recordsAnEvent).toBe(true)
    expect(plain.keepsACopyInProductStorage).toBe(false)
    expect(plain.showsTheSharedSettingLineFirst).toBe(false)
    expect(download({ sharedSettingOn: true }).showsTheSharedSettingLineFirst).toBe(true)
  })
})

describe('fileShare', () => {
  it('has no share action of its own', () => {
    const share = fileShare()
    expect(share.hasItsOwnShareAction).toBe(false)
    expect(share.theItemsGrantsGovernIt).toBe(true)
    expect(share.anExpiringLinkTakesTheFileWithIt).toBe(true)
    expect(share.aGuestWithAnItemGrantCanDownload).toBe(true)
  })
})

describe('failedChunk', () => {
  it('refuses a bad chunk and never shows a partial file', () => {
    const failed = failedChunk({ failures: 1 })
    expect(failed.refused).toBe(true)
    expect(failed.namesTheFileAndPosition).toBe(true)
    expect(failed.showsAPartialFile).toBe(false)
    expect(failed.offersARetry).toBe(true)
    expect(failed.markedDamagedAtFailures).toBe(Number.POSITIVE_INFINITY)
    expect(failedChunk({ failures: 2 }).markedDamagedAtFailures).toBe(2)
  })
})

describe('filesInADeletedItem', () => {
  it('takes the files to the trash and back on a restore', () => {
    const restored = filesInADeletedItem({ restored: true })
    expect(restored.writesTombstonesForFiles).toBe(true)
    expect(restored.restoreBringsTheFilesBack).toBe(true)
    expect(restored.emptyingTheTrashRemovesTheCiphertext).toBe(true)
    expect(restored.showsTheFileCountOnTheConfirmation).toBe(true)
    expect(filesInADeletedItem({ restored: false }).restoreBringsTheFilesBack).toBe(false)
  })
})
