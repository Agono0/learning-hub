/**
 * A file too large to hold in memory (spec 27.70, ENC-690..699).
 *
 * A file over the threshold is encrypted in chunks, each chunk authenticated
 * with its index and the item id, and the manifest is written last so its
 * presence means every chunk is there. These functions take the file and chunk
 * state as input and state the rules; no plaintext passes through them.
 */

export const CHUNKED_FILE_LIMITS = [
  'cannotHideTheFilesApproximateSize',
  'cannotHideHowManyChunksWereRead',
  'cannotMakeAPartialReadSafe',
  'cannotDetectAFileChangedWithoutSizeOrModifiedTime',
  'cannotKeepPeakMemoryUnderOneChunkWhenThePlatformBufferIsLarger',
  'cannotRecoverAFileWhoseManifestIsLost',
] as const

export const SINGLE_PASS_LIMIT_BYTES = 4 * 1024 * 1024
export const DEFAULT_CHUNK_BYTES = 1024 * 1024
export const UPLOAD_RESUME_HOURS = 24

export function chunkedFileLimits(): readonly string[] {
  return CHUNKED_FILE_LIMITS
}

/** ENC-690: chunking, with the index authenticated. */
export function chunkedEncryption(input: { bytes: number }): {
  chunked: boolean
  thresholdBytes: number
  chunkCarriesIndexAndCount: true
  nonceDerivedFromKeyIndexAndAFileValue: true
  swappedChunksFail: true
  truncatedFileDetected: true
  oneChunkPlaintextAtATime: true
} {
  return {
    chunked: input.bytes > SINGLE_PASS_LIMIT_BYTES,
    thresholdBytes: SINGLE_PASS_LIMIT_BYTES,
    chunkCarriesIndexAndCount: true,
    nonceDerivedFromKeyIndexAndAFileValue: true,
    swappedChunksFail: true,
    truncatedFileDetected: true,
    oneChunkPlaintextAtATime: true,
  }
}

/** ENC-691: the size comes from the manifest, not from the current default. */
export function chunkSize(input: { manifestBytes: number | null }): {
  defaultBytes: number
  usedBytes: number
  readFromTheManifest: boolean
  assumesTheCurrentDefault: boolean
  rewritesTheItemOnRead: false
  finalChunkMayBeShorter: true
  writesAZeroLengthFinalChunk: false
} {
  const fromManifest = input.manifestBytes !== null
  return {
    defaultBytes: DEFAULT_CHUNK_BYTES,
    usedBytes: fromManifest ? (input.manifestBytes as number) : DEFAULT_CHUNK_BYTES,
    readFromTheManifest: fromManifest,
    assumesTheCurrentDefault: !fromManifest,
    rewritesTheItemOnRead: false,
    finalChunkMayBeShorter: true,
    writesAZeroLengthFinalChunk: false,
  }
}

/** ENC-692: a file that grows while it is read fails the operation. */
export function fileChangedDuringRead(input: {
  sizeChanged: boolean
  modifiedTimeChanged: boolean
}): {
  failsTheOperation: boolean
  removesThePartialOutput: boolean
  countComesFromTheFirstRead: true
  retryReadsTheFileFresh: true
  detectsASilentChange: false
} {
  const changed = input.sizeChanged || input.modifiedTimeChanged
  return {
    failsTheOperation: changed,
    removesThePartialOutput: changed,
    countComesFromTheFirstRead: true,
    retryReadsTheFileFresh: true,
    detectsASilentChange: false,
  }
}

/** ENC-693: one bad chunk fails the whole open and names its index. */
export function corruptedChunk(input: { badChunkIndex: number }): {
  failsTheOpen: true
  returnsTheChunksThatPassed: false
  namesTheChunkIndex: number
  keepsPartialPlaintext: false
  tagCoversCiphertextIndexCountAndItemId: true
  secondFailureEndsTheSession: true
} {
  return {
    failsTheOpen: true,
    returnsTheChunksThatPassed: false,
    namesTheChunkIndex: input.badChunkIndex,
    keepsPartialPlaintext: false,
    tagCoversCiphertextIndexCountAndItemId: true,
    secondFailureEndsTheSession: true,
  }
}

/** ENC-694: the manifest is written last, so a resume is safe. */
export function resumeUpload(input: { highestConfirmedIndex: number }): {
  manifestWrittenLast: true
  resumesAfterIndex: number
  reDerivesNoncesFromTheSameFileValue: true
  reEncryptsEarlierChunks: false
  replacesAChunkWrittenTwice: true
  removesAnUnresumedUploadAfterHours: number
} {
  return {
    manifestWrittenLast: true,
    resumesAfterIndex: input.highestConfirmedIndex,
    reDerivesNoncesFromTheSameFileValue: true,
    reEncryptsEarlierChunks: false,
    replacesAChunkWrittenTwice: true,
    removesAnUnresumedUploadAfterHours: UPLOAD_RESUME_HOURS,
  }
}

/** ENC-695: a browser tab streams, or says it cannot. */
export function largeFileInATab(input: { canStream: boolean; canWriteAFileHandle: boolean }): {
  assemblesTheWholeFileInMemory: false
  streamChunkByChunk: boolean
  fallsBackToAFileHandle: boolean
  showsATooLargeMessage: boolean
  offersTheDesktopApp: boolean
  peakBufferChunks: number
  downloadNameCarriesAnItemIdOrKey: false
} {
  const usable = input.canStream || input.canWriteAFileHandle
  return {
    assemblesTheWholeFileInMemory: false,
    streamChunkByChunk: input.canStream,
    fallsBackToAFileHandle: !input.canStream && input.canWriteAFileHandle,
    showsATooLargeMessage: !usable,
    offersTheDesktopApp: !usable,
    peakBufferChunks: input.canStream ? 2 : 0,
    downloadNameCarriesAnItemIdOrKey: false,
  }
}

/** ENC-696: the limit is checked before anything is written. */
export function overTheLimit(input: { bytes: number }): {
  refused: boolean
  checkedBeforeEncryption: true
  namesTheLimitAndTheSize: boolean
  chunksWritten: number
  sameLimitForEveryAccount: true
  splitsTheFileForThePerson: false
} {
  const refused = input.bytes > SINGLE_PASS_LIMIT_BYTES * 1024
  return {
    refused,
    checkedBeforeEncryption: true,
    namesTheLimitAndTheSize: refused,
    chunksWritten: 0,
    sameLimitForEveryAccount: true,
    splitsTheFileForThePerson: false,
  }
}

/** ENC-697: a delete during a write leaves no chunk behind. */
export function deleteDuringWrite(input: { writerStillRunning: boolean }): {
  deleteIsImmediateForThePerson: true
  theWriterRemovesItsChunks: boolean
  cleanupRunsOnTheNextSync: boolean
  destroysTheItemKey: true
  retriesCleanupThreeTimes: true
  chunkOnAnOfflineDeviceStays: true
} {
  return {
    deleteIsImmediateForThePerson: true,
    theWriterRemovesItsChunks: input.writerStillRunning,
    cleanupRunsOnTheNextSync: !input.writerStillRunning,
    destroysTheItemKey: true,
    retriesCleanupThreeTimes: true,
    chunkOnAnOfflineDeviceStays: true,
  }
}

/** ENC-698: a move re-encrypts chunk by chunk and removes the source last. */
export function moveBetweenVaults(input: { destinationVerified: boolean }): {
  decryptsAndReEncryptsChunkByChunk: true
  removesTheSourceBeforeVerification: false
  sourceRemoved: boolean
  failedMoveLeavesTheSourceReadable: true
  usesTheDestinationsChunkSize: true
  doublesStorageDuringTheMove: true
  reservesTheSpaceInAdvance: false
} {
  return {
    decryptsAndReEncryptsChunkByChunk: true,
    removesTheSourceBeforeVerification: false,
    sourceRemoved: input.destinationVerified,
    failedMoveLeavesTheSourceReadable: true,
    usesTheDestinationsChunkSize: true,
    doublesStorageDuringTheMove: true,
    reservesTheSpaceInAdvance: false,
  }
}
