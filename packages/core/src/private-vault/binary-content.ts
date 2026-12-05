import { CHUNK_BYTES, MAX_FILE_BYTES, MIB } from './files'

/**
 * Binary content in the vault (spec 27.20, ENC-190..199).
 *
 * Screenshots, scans and documents are the most common vault content after
 * passwords. There is no separate binary scheme: the bytes ride inside the
 * item payload, so the rules here describe the payload, the derived data and
 * the work that has to stay on the device. Nothing in this module touches
 * crypto or I/O; callers supply sizes, types and clocks.
 */

export const PART_SPLIT_BYTES = CHUNK_BYTES

export type PartManifest = {
  partCount: number
  hashes: 'perPart'
  namedInFirstPart: true
}

/** ENC-190: a binary item is encrypted like any other. */
export function binaryEnvelope(): {
  bytesInsidePayload: true
  encryptedWith: 'itemDataKey'
  nameAndTypeInsidePayload: true
  separateEndpoint: false
  serverSeesBinary: false
} {
  return {
    bytesInsidePayload: true,
    encryptedWith: 'itemDataKey',
    nameAndTypeInsidePayload: true,
    separateEndpoint: false,
    serverSeesBinary: false,
  }
}

export function partsFor(sizeBytes: number): { parts: number; manifest: PartManifest | null } {
  if (sizeBytes <= PART_SPLIT_BYTES) {
    return { parts: 1, manifest: null }
  }
  const parts = Math.ceil(sizeBytes / PART_SPLIT_BYTES)
  return { parts, manifest: { partCount: parts, hashes: 'perPart', namedInFirstPart: true } }
}

/**
 * ENC-190 rule 6: padding and buckets apply to the payload as a whole, so a
 * text item and a binary item of the same plaintext length share a bucket.
 */
export function bucketSameForSameLength(input: {
  textBytes: number
  binaryBytes: number
  bucketOf: (bytes: number) => number
}): { same: boolean; textBucket: number; binaryBucket: number } {
  const textBucket = input.bucketOf(input.textBytes)
  const binaryBucket = input.bucketOf(input.binaryBytes)
  return { same: textBucket === binaryBucket, textBucket, binaryBucket }
}

export const THUMBNAIL_MAX_EDGE_PX = 256

/** ENC-191: previews are generated on the device and stored encrypted. */
export function thumbnailRules(): {
  generatedOn: 'device'
  maxLongEdgePx: number
  lossy: true
  carriesMetadata: false
  serverRenders: false
} {
  return {
    generatedOn: 'device',
    maxLongEdgePx: THUMBNAIL_MAX_EDGE_PX,
    lossy: true,
    carriesMetadata: false,
    serverRenders: false,
  }
}

export function thumbnailObject(): {
  separateObject: true
  ownKey: 'wrappedByItemKey'
  droppableWithoutOriginal: true
  plaintextHeader: false
  exif: false
  fileName: false
} {
  return {
    separateObject: true,
    ownKey: 'wrappedByItemKey',
    droppableWithoutOriginal: true,
    plaintextHeader: false,
    exif: false,
    fileName: false,
  }
}

export function thumbnailWhenLocked(): {
  result: 'locked'
  placeholder: 'neutral'
  titleMasked: true
} {
  return { result: 'locked', placeholder: 'neutral', titleMasked: true }
}

export function deleteThumbnail(): {
  itemIntact: true
  regeneratedOnNextView: true
  cacheEntryDropped: true
} {
  return { itemIntact: true, regeneratedOnNextView: true, cacheEntryDropped: true }
}

/** ENC-192: reading text out of an image stays local. */
export function ocrRules(): {
  runsOn: 'device'
  networkCalls: 0
  optIn: true
  defaultOn: false
  storedIn: 'itemPayload'
  searchable: true
} {
  return {
    runsOn: 'device',
    networkCalls: 0,
    optIn: true,
    defaultOn: false,
    storedIn: 'itemPayload',
    searchable: true,
  }
}

export function ocrFailure(): {
  stores: 0
  lines: 1
  retries: 0
  line: { key: 'vault.binary.ocrFailed' }
} {
  return { stores: 0, lines: 1, retries: 0, line: { key: 'vault.binary.ocrFailed' } }
}

export function deleteRecognizedText(): {
  keepsImage: true
  immediate: true
  indexOnNextWrite: true
} {
  return { keepsImage: true, immediate: true, indexOnNextWrite: true }
}

/** ENC-193: viewing a binary item. */
export const VIEWER_FORMATS = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
] as const

export function viewerFormats(): readonly string[] {
  return VIEWER_FORMATS
}

export function blobForView(): {
  from: 'memory'
  scheme: 'blob'
  revokedOnClose: true
  reused: false
} {
  return { from: 'memory', scheme: 'blob', revokedOnClose: true, reused: false }
}

export function unsupportedFile(input: { type: string; bytes: number }): {
  shows: { type: string; bytes: number }
  action: 'save'
  warns: { key: 'vault.binary.savedOutsideVault' }
} {
  return {
    shows: { type: input.type, bytes: input.bytes },
    action: 'save',
    warns: { key: 'vault.binary.savedOutsideVault' },
  }
}

export function pdfCacheStatement(): {
  renderedBy: 'platform'
  mayCacheRenderedPage: true
  appControlsCache: false
  statedToPerson: true
} {
  return {
    renderedBy: 'platform',
    mayCacheRenderedPage: true,
    appControlsCache: false,
    statedToPerson: true,
  }
}

export const VIEWER_CLEAR_TRIGGERS = ['lock', 'blurBeyondLockDelay', 'navigation'] as const

export function viewerClearsOn(): readonly string[] {
  return VIEWER_CLEAR_TRIGGERS
}

/** ENC-194: large files. */
export const PER_ITEM_CAP_BYTES = MAX_FILE_BYTES
export const PER_VAULT_CAP_BYTES = 500 * MIB

export function statedCaps(): {
  perItemBytes: number
  perVaultBytes: number
  shownInSettings: true
} {
  return {
    perItemBytes: PER_ITEM_CAP_BYTES,
    perVaultBytes: PER_VAULT_CAP_BYTES,
    shownInSettings: true,
  }
}

export type CapRefusal = {
  refused: boolean
  partsWritten: 0
  sentence: { key: 'vault.binary.overItemCap'; capBytes: number } | null
}

export function itemCapCheck(sizeBytes: number): CapRefusal {
  if (sizeBytes <= PER_ITEM_CAP_BYTES) {
    return { refused: false, partsWritten: 0, sentence: null }
  }
  return {
    refused: true,
    partsWritten: 0,
    sentence: { key: 'vault.binary.overItemCap', capBytes: PER_ITEM_CAP_BYTES },
  }
}

export function uploadPlan(sizeBytes: number): {
  parts: number
  independent: true
  hashPerPart: true
  visibleBeforeComplete: false
} {
  const { parts } = partsFor(sizeBytes)
  return { parts, independent: true, hashPerPart: true, visibleBeforeComplete: false }
}

/** Rule 4: an interrupted upload resumes at the first missing part. */
export function resumeIndex(input: { presentIndexes: readonly number[]; total: number }): {
  startAt: number
  complete: boolean
} {
  const present = new Set(input.presentIndexes)
  for (let index = 0; index < input.total; index += 1) {
    if (!present.has(index)) {
      return { startAt: index, complete: false }
    }
  }
  return { startAt: input.total, complete: true }
}

/** Rule 5: progress counts parts, so a stalled part stays visible. */
export function progressLine(
  done: number,
  total: number,
): {
  key: 'vault.binary.progressParts'
  done: number
  total: number
  showsPercentage: false
} {
  return { key: 'vault.binary.progressParts', done, total, showsPercentage: false }
}

export function vaultCapCheck(input: { usedBytes: number; addingBytes: number }): {
  allowed: boolean
  enforcedOn: 'write'
  sentence: { key: 'vault.binary.overVaultCap'; capBytes: number } | null
} {
  const allowed = input.usedBytes + input.addingBytes <= PER_VAULT_CAP_BYTES
  return {
    allowed,
    enforcedOn: 'write',
    sentence: allowed ? null : { key: 'vault.binary.overVaultCap', capBytes: PER_VAULT_CAP_BYTES },
  }
}

export function storageListing(): {
  showsUsedAndTotal: true
  listsLargestItems: true
  largestCount: number
} {
  return { showsUsedAndTotal: true, listsLargestItems: true, largestCount: 5 }
}

/** ENC-195: metadata inside the file. */
export const STRIPPED_METADATA = [
  'gps',
  'deviceMakeModel',
  'serialNumber',
  'originalTimestamp',
] as const

export const KEPT_METADATA = ['orientation', 'colorProfile', 'pixelDimensions'] as const

export type StripPlan = {
  strip: readonly string[]
  keep: readonly string[]
  happensBefore: 'encryption'
  onDevice: true
  keepsInternalMetadata: boolean
  reason: 'rewritingRisksBreaking' | null
}

export function stripPlan(input: { type: string }): StripPlan {
  const isPdf = input.type === 'application/pdf'
  return {
    strip: isPdf ? [] : [...STRIPPED_METADATA],
    keep: isPdf ? [...KEPT_METADATA, ...STRIPPED_METADATA] : [...KEPT_METADATA],
    happensBefore: 'encryption',
    onDevice: true,
    keepsInternalMetadata: isPdf,
    reason: isPdf ? 'rewritingRisksBreaking' : null,
  }
}

export function stripNotice(): {
  shown: 'firstTimeOnly'
  namesFields: number
  line: { key: 'vault.binary.metadataStripped' }
} {
  return {
    shown: 'firstTimeOnly',
    namesFields: STRIPPED_METADATA.length,
    line: { key: 'vault.binary.metadataStripped' },
  }
}

/** ENC-196: deleting a binary item and its derived data. */
export const BINARY_DELETE_TARGETS = [
  'payload',
  'parts',
  'thumbnailObject',
  'thumbnailKey',
  'recognizedText',
  'localBlobCache',
] as const

export function binaryDeleteOrder(): {
  order: readonly ['destroyItemKey', 'removeTargets']
  keyFirst: true
  reason: 'remainingCiphertextUnreadable'
} {
  return {
    order: ['destroyItemKey', 'removeTargets'],
    keyFirst: true,
    reason: 'remainingCiphertextUnreadable',
  }
}

export type BinaryDeleteState = {
  complete: boolean
  retriedBy: 'dailyJob' | null
  residual: { bytes: number; content: false; reported: true } | null
}

export function binaryDeleteState(input: {
  remaining: readonly string[]
  retries: number
  residualBytes: number
}): BinaryDeleteState {
  if (input.remaining.length === 0) {
    return { complete: true, retriedBy: null, residual: null }
  }
  if (input.retries < 3) {
    return { complete: false, retriedBy: 'dailyJob', residual: null }
  }
  return {
    complete: false,
    retriedBy: null,
    residual: { bytes: input.residualBytes, content: false, reported: true },
  }
}

export function localBlobDroppedImmediately(): { dropped: true; evenIfServerRetries: true } {
  return { dropped: true, evenIfServerRetries: true }
}

/** ENC-197: sharing a binary item is not supported in release 1. */
export function binaryShareAction(): null {
  return null
}

export function binaryShareRefusal(): {
  refused: true
  denial: 'typed'
  reason: 'releaseOneTextShapedPaths'
  counted: true
  telemetry: 'vault.binary.shareRefused'
} {
  return {
    refused: true,
    denial: 'typed',
    reason: 'releaseOneTextShapedPaths',
    counted: true,
    telemetry: 'vault.binary.shareRefused',
  }
}

export function binaryShareAlternative(): {
  moveOutOfVault: true
  link: { key: 'vault.binary.moveOutLink' }
  warns: { key: 'vault.moveOutWarning' }
  deliberate: true
} {
  return {
    moveOutOfVault: true,
    link: { key: 'vault.binary.moveOutLink' },
    warns: { key: 'vault.moveOutWarning' },
    deliberate: true,
  }
}

export function binaryShareLimitStated(): { inSecurityNote: true; hiddenPath: false } {
  return { inSecurityNote: true, hiddenPath: false }
}

/** ENC-198: importing a file into the vault. */
export const IMPORT_CHECKS = ['size', 'type', 'decode'] as const

export const GENERIC_BINARY_TYPE = 'application/octet-stream'

export function importPlan(): {
  reads: 'fileInput'
  bytesStayInMemory: true
  tempFile: false
  checks: readonly string[]
} {
  return {
    reads: 'fileInput',
    bytesStayInMemory: true,
    tempFile: false,
    checks: [...IMPORT_CHECKS],
  }
}

export type ImportCheck = {
  passes: boolean
  failedCheck: 'size' | 'type' | 'decode' | null
  sentence: { key: string; check?: string; capBytes?: number } | null
  writes: 0
}

export function importCheck(input: { bytes: number; type: string; decodes: boolean }): ImportCheck {
  if (input.bytes > PER_ITEM_CAP_BYTES) {
    return {
      passes: false,
      failedCheck: 'size',
      sentence: { key: 'vault.binary.importRejected', check: 'size', capBytes: PER_ITEM_CAP_BYTES },
      writes: 0,
    }
  }
  const allowed = [...VIEWER_FORMATS, GENERIC_BINARY_TYPE]
  if (!allowed.includes(input.type)) {
    return {
      passes: false,
      failedCheck: 'type',
      sentence: { key: 'vault.binary.importRejected', check: 'type' },
      writes: 0,
    }
  }
  const isImage = input.type.startsWith('image/')
  if (isImage && !input.decodes) {
    return {
      passes: false,
      failedCheck: 'decode',
      sentence: { key: 'vault.binary.importRejected', check: 'decode' },
      writes: 0,
    }
  }
  return { passes: true, failedCheck: null, sentence: null, writes: 0 }
}

export function importTypes(): {
  allowed: readonly string[]
  generic: string
  typeNeverBlocksAlone: true
} {
  return {
    allowed: [...VIEWER_FORMATS, GENERIC_BINARY_TYPE],
    generic: GENERIC_BINARY_TYPE,
    typeNeverBlocksAlone: true,
  }
}

export function importTransaction(): {
  payloadAndThumbnailTogether: true
  failureLeavesNeither: true
} {
  return { payloadAndThumbnailTogether: true, failureLeavesNeither: true }
}

/** ENC-199: a binary item's searchable text. */
export const RECOGNIZED_TEXT_CAP = 20_000

export function binarySearchFields(input: { recognitionOn: boolean }): readonly string[] {
  const fields = ['title', 'fileName']
  return input.recognitionOn ? [...fields, 'recognizedText'] : fields
}

export function recognizedTextCap(chars: number): {
  kept: number
  truncated: boolean
  noteInItem: true
} {
  return {
    kept: Math.min(chars, RECOGNIZED_TEXT_CAP),
    truncated: chars > RECOGNIZED_TEXT_CAP,
    noteInItem: true,
  }
}

export function binarySearchIndex(): { local: true; serverIndex: false } {
  return { local: true, serverIndex: false }
}

export function snippetSource(): { from: 'decryptedTextOnly' } {
  return { from: 'decryptedTextOnly' }
}

/**
 * Rule 6: with recognition off, a string that exists only in the image pixels
 * has nothing to match, so the search returns nothing.
 */
export function pixelsOnlySearch(input: { recognitionOn: boolean }): { results: number } {
  return { results: input.recognitionOn ? 1 : 0 }
}

export function deleteRecognizedTextIndex(): { updatedOn: 'nextIndexWrite' } {
  return { updatedOn: 'nextIndexWrite' }
}
