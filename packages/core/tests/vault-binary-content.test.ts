import { describe, expect, it } from 'vitest'

import {
  BINARY_DELETE_TARGETS,
  GENERIC_BINARY_TYPE,
  IMPORT_CHECKS,
  KEPT_METADATA,
  PART_SPLIT_BYTES,
  PER_ITEM_CAP_BYTES,
  PER_VAULT_CAP_BYTES,
  RECOGNIZED_TEXT_CAP,
  STRIPPED_METADATA,
  THUMBNAIL_MAX_EDGE_PX,
  VIEWER_CLEAR_TRIGGERS,
  VIEWER_FORMATS,
  binaryDeleteOrder,
  binaryDeleteState,
  binaryEnvelope,
  binarySearchFields,
  binarySearchIndex,
  binaryShareAction,
  binaryShareAlternative,
  binaryShareLimitStated,
  binaryShareRefusal,
  blobForView,
  bucketSameForSameLength,
  deleteRecognizedText,
  deleteRecognizedTextIndex,
  deleteThumbnail,
  importCheck,
  importPlan,
  importTransaction,
  importTypes,
  itemCapCheck,
  localBlobDroppedImmediately,
  ocrFailure,
  ocrRules,
  partsFor,
  pdfCacheStatement,
  pixelsOnlySearch,
  progressLine,
  recognizedTextCap,
  resumeIndex,
  snippetSource,
  statedCaps,
  storageListing,
  stripNotice,
  stripPlan,
  thumbnailObject,
  thumbnailRules,
  thumbnailWhenLocked,
  unsupportedFile,
  uploadPlan,
  vaultCapCheck,
  viewerClearsOn,
  viewerFormats,
} from '../src/private-vault/binary-content'

const MIB = 1024 * 1024

describe('a binary item is encrypted like any other', () => {
  it('keeps the bytes, the name and the type inside the payload', () => {
    expect(binaryEnvelope()).toEqual({
      bytesInsidePayload: true,
      encryptedWith: 'itemDataKey',
      nameAndTypeInsidePayload: true,
      separateEndpoint: false,
      serverSeesBinary: false,
    })
  })

  it('splits above a mebibyte and names the parts in the first one', () => {
    expect(PART_SPLIT_BYTES).toBe(MIB)
    expect(partsFor(MIB)).toEqual({ parts: 1, manifest: null })
    expect(partsFor(MIB + 1)).toEqual({
      parts: 2,
      manifest: { partCount: 2, hashes: 'perPart', namedInFirstPart: true },
    })
    expect(partsFor(3 * MIB).parts).toBe(3)
  })

  it('gives a text item and a binary item of the same length the same bucket', () => {
    const bucketOf = (bytes: number) => Math.ceil(bytes / 4096) * 4096
    const result = bucketSameForSameLength({ textBytes: 5000, binaryBytes: 5000, bucketOf })
    expect(result.same).toBe(true)
    expect(result.textBucket).toBe(result.binaryBucket)
    expect(bucketSameForSameLength({ textBytes: 5000, binaryBytes: 9000, bucketOf }).same).toBe(
      false,
    )
  })
})

describe('previews are encrypted too', () => {
  it('generates a small lossy thumbnail on the device with no metadata', () => {
    expect(THUMBNAIL_MAX_EDGE_PX).toBe(256)
    expect(thumbnailRules()).toEqual({
      generatedOn: 'device',
      maxLongEdgePx: 256,
      lossy: true,
      carriesMetadata: false,
      serverRenders: false,
    })
  })

  it('stores the thumbnail as its own object with no plaintext header, exif or name', () => {
    const object = thumbnailObject()
    expect(object.separateObject).toBe(true)
    expect(object.ownKey).toBe('wrappedByItemKey')
    expect(object.plaintextHeader).toBe(false)
    expect(object.exif).toBe(false)
    expect(object.fileName).toBe(false)
  })

  it('returns locked with a neutral placeholder and a masked title', () => {
    expect(thumbnailWhenLocked()).toEqual({
      result: 'locked',
      placeholder: 'neutral',
      titleMasked: true,
    })
  })

  it('can be deleted without touching the item', () => {
    expect(deleteThumbnail()).toEqual({
      itemIntact: true,
      regeneratedOnNextView: true,
      cacheEntryDropped: true,
    })
  })
})

describe('reading text out of an image stays local', () => {
  it('runs on the device with no network call, opt-in and off by default', () => {
    expect(ocrRules()).toEqual({
      runsOn: 'device',
      networkCalls: 0,
      optIn: true,
      defaultOn: false,
      storedIn: 'itemPayload',
      searchable: true,
    })
  })

  it('stores nothing on failure, shows one line and does not loop', () => {
    const failure = ocrFailure()
    expect(failure.stores).toBe(0)
    expect(failure.lines).toBe(1)
    expect(failure.retries).toBe(0)
    expect(failure.line.key).toBe('vault.binary.ocrFailed')
  })

  it('lets the recognized text be deleted while the image stays', () => {
    expect(deleteRecognizedText()).toEqual({
      keepsImage: true,
      immediate: true,
      indexOnNextWrite: true,
    })
  })
})

describe('viewing a binary item', () => {
  it('opens five formats in the viewer', () => {
    expect(viewerFormats()).toEqual([...VIEWER_FORMATS])
    expect(VIEWER_FORMATS).toHaveLength(5)
    expect(VIEWER_FORMATS).toContain('application/pdf')
  })

  it('hands bytes to the viewer through a blob URL that is revoked and never reused', () => {
    expect(blobForView()).toEqual({
      from: 'memory',
      scheme: 'blob',
      revokedOnClose: true,
      reused: false,
    })
  })

  it('shows type and size with a save action for an unsupported format', () => {
    expect(unsupportedFile({ type: 'application/zip', bytes: 2048 })).toEqual({
      shows: { type: 'application/zip', bytes: 2048 },
      action: 'save',
      warns: { key: 'vault.binary.savedOutsideVault' },
    })
  })

  it('states that the platform may cache a rendered PDF page', () => {
    expect(pdfCacheStatement()).toEqual({
      renderedBy: 'platform',
      mayCacheRenderedPage: true,
      appControlsCache: false,
      statedToPerson: true,
    })
  })

  it('clears the viewer on lock, on blur past the delay and on navigation', () => {
    expect(viewerClearsOn()).toEqual(['lock', 'blurBeyondLockDelay', 'navigation'])
    expect(VIEWER_CLEAR_TRIGGERS).toHaveLength(3)
  })
})

describe('large files in the vault', () => {
  it('states both caps in settings', () => {
    expect(PER_ITEM_CAP_BYTES).toBe(25 * MIB)
    expect(PER_VAULT_CAP_BYTES).toBe(500 * MIB)
    expect(statedCaps()).toEqual({
      perItemBytes: 25 * MIB,
      perVaultBytes: 500 * MIB,
      shownInSettings: true,
    })
  })

  it('refuses a file over the item cap whole, writing no part', () => {
    expect(itemCapCheck(PER_ITEM_CAP_BYTES).refused).toBe(false)
    const refusal = itemCapCheck(PER_ITEM_CAP_BYTES + 1)
    expect(refusal.refused).toBe(true)
    expect(refusal.partsWritten).toBe(0)
    expect(refusal.sentence).toEqual({
      key: 'vault.binary.overItemCap',
      capBytes: PER_ITEM_CAP_BYTES,
    })
  })

  it('uploads parts independently with a hash each and hides the item until complete', () => {
    expect(uploadPlan(20 * MIB)).toEqual({
      parts: 20,
      independent: true,
      hashPerPart: true,
      visibleBeforeComplete: false,
    })
  })

  it('resumes at the first missing part', () => {
    expect(resumeIndex({ presentIndexes: [0, 1, 3], total: 5 })).toEqual({
      startAt: 2,
      complete: false,
    })
    expect(resumeIndex({ presentIndexes: [0, 1, 2], total: 3 })).toEqual({
      startAt: 3,
      complete: true,
    })
  })

  it('counts parts in progress rather than a percentage of bytes', () => {
    expect(progressLine(3, 12)).toEqual({
      key: 'vault.binary.progressParts',
      done: 3,
      total: 12,
      showsPercentage: false,
    })
  })

  it('enforces the vault cap on write and lists the largest items', () => {
    expect(vaultCapCheck({ usedBytes: 0, addingBytes: PER_VAULT_CAP_BYTES }).allowed).toBe(true)
    const over = vaultCapCheck({ usedBytes: PER_VAULT_CAP_BYTES, addingBytes: 1 })
    expect(over.allowed).toBe(false)
    expect(over.enforcedOn).toBe('write')
    expect(over.sentence?.key).toBe('vault.binary.overVaultCap')
    expect(storageListing()).toEqual({
      showsUsedAndTotal: true,
      listsLargestItems: true,
      largestCount: 5,
    })
  })
})

describe('metadata inside the file', () => {
  it('strips four identifying fields and keeps three that change how the image looks', () => {
    expect(STRIPPED_METADATA).toHaveLength(4)
    expect(KEPT_METADATA).toHaveLength(3)
    expect(stripPlan({ type: 'image/jpeg' })).toEqual({
      strip: [...STRIPPED_METADATA],
      keep: [...KEPT_METADATA],
      happensBefore: 'encryption',
      onDevice: true,
      keepsInternalMetadata: false,
      reason: null,
    })
  })

  it('leaves a PDF alone and says why', () => {
    const plan = stripPlan({ type: 'application/pdf' })
    expect(plan.strip).toEqual([])
    expect(plan.keepsInternalMetadata).toBe(true)
    expect(plan.reason).toBe('rewritingRisksBreaking')
  })

  it('shows one line the first time naming the four removed fields', () => {
    expect(stripNotice()).toEqual({
      shown: 'firstTimeOnly',
      namesFields: 4,
      line: { key: 'vault.binary.metadataStripped' },
    })
  })
})

describe('deleting a binary item and its derived data', () => {
  it('names six targets and destroys the key first', () => {
    expect([...BINARY_DELETE_TARGETS]).toHaveLength(6)
    expect(binaryDeleteOrder()).toEqual({
      order: ['destroyItemKey', 'removeTargets'],
      keyFirst: true,
      reason: 'remainingCiphertextUnreadable',
    })
  })

  it('is complete only when every target is gone', () => {
    expect(binaryDeleteState({ remaining: [], retries: 0, residualBytes: 0 })).toEqual({
      complete: true,
      retriedBy: null,
      residual: null,
    })
  })

  it('retries a partial delete by a daily job, then reports a residual object', () => {
    const partial = binaryDeleteState({ remaining: ['parts'], retries: 1, residualBytes: 4096 })
    expect(partial.complete).toBe(false)
    expect(partial.retriedBy).toBe('dailyJob')
    expect(partial.residual).toBeNull()
    const residual = binaryDeleteState({ remaining: ['parts'], retries: 3, residualBytes: 4096 })
    expect(residual.complete).toBe(false)
    expect(residual.retriedBy).toBeNull()
    expect(residual.residual).toEqual({ bytes: 4096, content: false, reported: true })
  })

  it('drops the local blob immediately even if the server delete is retried', () => {
    expect(localBlobDroppedImmediately()).toEqual({ dropped: true, evenIfServerRetries: true })
  })
})

describe('sharing a binary item in release 1', () => {
  it('has no share action and refuses a crafted request with the typed denial', () => {
    expect(binaryShareAction()).toBeNull()
    expect(binaryShareRefusal()).toEqual({
      refused: true,
      denial: 'typed',
      reason: 'releaseOneTextShapedPaths',
      counted: true,
      telemetry: 'vault.binary.shareRefused',
    })
  })

  it('offers moving the file out of the vault as the alternative, with the warning', () => {
    const alternative = binaryShareAlternative()
    expect(alternative.moveOutOfVault).toBe(true)
    expect(alternative.link.key).toBe('vault.binary.moveOutLink')
    expect(alternative.warns.key).toBe('vault.moveOutWarning')
    expect(alternative.deliberate).toBe(true)
  })

  it('states the limit in the security note', () => {
    expect(binaryShareLimitStated()).toEqual({ inSecurityNote: true, hiddenPath: false })
  })
})

describe('importing a file into the vault', () => {
  it('reads through a file input and writes no temporary file', () => {
    expect(importPlan()).toEqual({
      reads: 'fileInput',
      bytesStayInMemory: true,
      tempFile: false,
      checks: [...IMPORT_CHECKS],
    })
    expect([...IMPORT_CHECKS]).toEqual(['size', 'type', 'decode'])
  })

  it('checks size first, then type, then decode, and writes nothing on failure', () => {
    const tooBig = importCheck({
      bytes: PER_ITEM_CAP_BYTES + 1,
      type: 'nonsense/type',
      decodes: false,
    })
    expect(tooBig.failedCheck).toBe('size')
    expect(tooBig.writes).toBe(0)
    const badType = importCheck({ bytes: 10, type: 'nonsense/type', decodes: false })
    expect(badType.failedCheck).toBe('type')
    expect(badType.sentence).toEqual({ key: 'vault.binary.importRejected', check: 'type' })
    const badImage = importCheck({ bytes: 10, type: 'image/png', decodes: false })
    expect(badImage.failedCheck).toBe('decode')
    expect(importCheck({ bytes: 10, type: 'image/png', decodes: true }).passes).toBe(true)
  })

  it('accepts the generic binary type so the type never blocks an import alone', () => {
    expect(importTypes().generic).toBe(GENERIC_BINARY_TYPE)
    expect(importTypes().allowed).toContain(GENERIC_BINARY_TYPE)
    expect(importCheck({ bytes: 10, type: GENERIC_BINARY_TYPE, decodes: false }).passes).toBe(true)
  })

  it('writes the payload and the thumbnail together', () => {
    expect(importTransaction()).toEqual({
      payloadAndThumbnailTogether: true,
      failureLeavesNeither: true,
    })
  })
})

describe("a binary item's searchable text", () => {
  it('searches title and file name, plus recognized text only when the feature is on', () => {
    expect(binarySearchFields({ recognitionOn: false })).toEqual(['title', 'fileName'])
    expect(binarySearchFields({ recognitionOn: true })).toEqual([
      'title',
      'fileName',
      'recognizedText',
    ])
  })

  it('caps recognized text at twenty thousand characters with a note', () => {
    expect(RECOGNIZED_TEXT_CAP).toBe(20_000)
    expect(recognizedTextCap(5_000)).toEqual({ kept: 5_000, truncated: false, noteInItem: true })
    expect(recognizedTextCap(25_000)).toEqual({ kept: 20_000, truncated: true, noteInItem: true })
  })

  it('keeps the index local and builds snippets from decrypted text only', () => {
    expect(binarySearchIndex()).toEqual({ local: true, serverIndex: false })
    expect(snippetSource()).toEqual({ from: 'decryptedTextOnly' })
  })

  it('returns nothing for text that exists only in the pixels while recognition is off', () => {
    expect(pixelsOnlySearch({ recognitionOn: false }).results).toBe(0)
    expect(pixelsOnlySearch({ recognitionOn: true }).results).toBe(1)
  })

  it('updates the index on the next write after recognized text is deleted', () => {
    expect(deleteRecognizedTextIndex()).toEqual({ updatedOn: 'nextIndexWrite' })
  })
})
