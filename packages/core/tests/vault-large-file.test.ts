import { describe, expect, it } from 'vitest'
import {
  CHUNKED_FILE_LIMITS,
  DEFAULT_CHUNK_BYTES,
  SINGLE_PASS_LIMIT_BYTES,
  UPLOAD_RESUME_HOURS,
  chunkSize,
  chunkedEncryption,
  chunkedFileLimits,
  corruptedChunk,
  deleteDuringWrite,
  fileChangedDuringRead,
  largeFileInATab,
  moveBetweenVaults,
  overTheLimit,
  resumeUpload,
} from '../src/private-vault'

describe('chunked file limits', () => {
  it('states the six things chunking cannot promise', () => {
    expect(chunkedFileLimits()).toEqual(CHUNKED_FILE_LIMITS)
    expect(CHUNKED_FILE_LIMITS.length).toBe(6)
    expect(CHUNKED_FILE_LIMITS).toContain('cannotRecoverAFileWhoseManifestIsLost')
  })
})

describe('chunkedEncryption', () => {
  it('chunks above four mebibytes and not below', () => {
    expect(SINGLE_PASS_LIMIT_BYTES).toBe(4194304)
    expect(chunkedEncryption({ bytes: SINGLE_PASS_LIMIT_BYTES }).chunked).toBe(false)
    expect(chunkedEncryption({ bytes: SINGLE_PASS_LIMIT_BYTES + 1 }).chunked).toBe(true)
  })

  it('authenticates the index and keeps one chunk of plaintext at a time', () => {
    const chunked = chunkedEncryption({ bytes: 10_000_000 })
    expect(chunked.chunkCarriesIndexAndCount).toBe(true)
    expect(chunked.swappedChunksFail).toBe(true)
    expect(chunked.truncatedFileDetected).toBe(true)
    expect(chunked.oneChunkPlaintextAtATime).toBe(true)
  })
})

describe('chunkSize', () => {
  it('uses the manifest size and never the current default', () => {
    expect(DEFAULT_CHUNK_BYTES).toBe(1048576)
    const fromManifest = chunkSize({ manifestBytes: 524288 })
    expect(fromManifest.usedBytes).toBe(524288)
    expect(fromManifest.readFromTheManifest).toBe(true)
    expect(fromManifest.assumesTheCurrentDefault).toBe(false)
    expect(fromManifest.rewritesTheItemOnRead).toBe(false)
  })

  it('falls back to the default and never writes a zero length final chunk', () => {
    const fresh = chunkSize({ manifestBytes: null })
    expect(fresh.usedBytes).toBe(DEFAULT_CHUNK_BYTES)
    expect(fresh.assumesTheCurrentDefault).toBe(true)
    expect(fresh.finalChunkMayBeShorter).toBe(true)
    expect(fresh.writesAZeroLengthFinalChunk).toBe(false)
  })
})

describe('fileChangedDuringRead', () => {
  it('fails when the size or the modified time changed and removes the output', () => {
    const grown = fileChangedDuringRead({ sizeChanged: true, modifiedTimeChanged: false })
    expect(grown.failsTheOperation).toBe(true)
    expect(grown.removesThePartialOutput).toBe(true)
    expect(grown.detectsASilentChange).toBe(false)
  })

  it('passes an unchanged file', () => {
    const same = fileChangedDuringRead({ sizeChanged: false, modifiedTimeChanged: false })
    expect(same.failsTheOperation).toBe(false)
    expect(same.retryReadsTheFileFresh).toBe(true)
    expect(same.countComesFromTheFirstRead).toBe(true)
  })
})

describe('corruptedChunk', () => {
  it('fails the whole open and names the index', () => {
    const corrupt = corruptedChunk({ badChunkIndex: 3 })
    expect(corrupt.failsTheOpen).toBe(true)
    expect(corrupt.namesTheChunkIndex).toBe(3)
    expect(corrupt.returnsTheChunksThatPassed).toBe(false)
    expect(corrupt.keepsPartialPlaintext).toBe(false)
  })

  it('covers index, count and item id in the tag', () => {
    expect(corruptedChunk({ badChunkIndex: 1 }).tagCoversCiphertextIndexCountAndItemId).toBe(true)
    expect(corruptedChunk({ badChunkIndex: 1 }).secondFailureEndsTheSession).toBe(true)
  })
})

describe('resumeUpload', () => {
  it('resumes after the highest confirmed index without re-encrypting', () => {
    const resume = resumeUpload({ highestConfirmedIndex: 7 })
    expect(resume.manifestWrittenLast).toBe(true)
    expect(resume.resumesAfterIndex).toBe(7)
    expect(resume.reEncryptsEarlierChunks).toBe(false)
    expect(resume.reDerivesNoncesFromTheSameFileValue).toBe(true)
  })

  it('removes an unresumed upload after twenty four hours', () => {
    expect(UPLOAD_RESUME_HOURS).toBe(24)
    expect(resumeUpload({ highestConfirmedIndex: 0 }).removesAnUnresumedUploadAfterHours).toBe(24)
    expect(resumeUpload({ highestConfirmedIndex: 0 }).replacesAChunkWrittenTwice).toBe(true)
  })
})

describe('largeFileInATab', () => {
  it('streams chunk by chunk and never assembles the file in memory', () => {
    const tab = largeFileInATab({ canStream: true, canWriteAFileHandle: false })
    expect(tab.streamChunkByChunk).toBe(true)
    expect(tab.assemblesTheWholeFileInMemory).toBe(false)
    expect(tab.peakBufferChunks).toBe(2)
    expect(tab.downloadNameCarriesAnItemIdOrKey).toBe(false)
  })

  it('falls back to a file handle and says when it can do neither', () => {
    const handle = largeFileInATab({ canStream: false, canWriteAFileHandle: true })
    expect(handle.fallsBackToAFileHandle).toBe(true)
    expect(handle.showsATooLargeMessage).toBe(false)
    const neither = largeFileInATab({ canStream: false, canWriteAFileHandle: false })
    expect(neither.showsATooLargeMessage).toBe(true)
    expect(neither.offersTheDesktopApp).toBe(true)
  })
})

describe('overTheLimit', () => {
  it('refuses before any chunk is written', () => {
    const refused = overTheLimit({ bytes: SINGLE_PASS_LIMIT_BYTES * 1024 + 1 })
    expect(refused.refused).toBe(true)
    expect(refused.chunksWritten).toBe(0)
    expect(refused.checkedBeforeEncryption).toBe(true)
    expect(refused.namesTheLimitAndTheSize).toBe(true)
  })

  it('keeps one limit and never splits the file for the person', () => {
    const fine = overTheLimit({ bytes: 1000 })
    expect(fine.refused).toBe(false)
    expect(fine.sameLimitForEveryAccount).toBe(true)
    expect(fine.splitsTheFileForThePerson).toBe(false)
  })
})

describe('deleteDuringWrite', () => {
  it('has the writer remove its chunks and destroys the key', () => {
    const running = deleteDuringWrite({ writerStillRunning: true })
    expect(running.theWriterRemovesItsChunks).toBe(true)
    expect(running.cleanupRunsOnTheNextSync).toBe(false)
    expect(running.destroysTheItemKey).toBe(true)
    expect(running.deleteIsImmediateForThePerson).toBe(true)
  })

  it('cleans up on the next sync when the writer is gone', () => {
    const gone = deleteDuringWrite({ writerStillRunning: false })
    expect(gone.cleanupRunsOnTheNextSync).toBe(true)
    expect(gone.retriesCleanupThreeTimes).toBe(true)
    expect(gone.chunkOnAnOfflineDeviceStays).toBe(true)
  })
})

describe('moveBetweenVaults', () => {
  it('removes the source only after the destination is verified', () => {
    expect(moveBetweenVaults({ destinationVerified: false }).sourceRemoved).toBe(false)
    expect(moveBetweenVaults({ destinationVerified: true }).sourceRemoved).toBe(true)
    expect(
      moveBetweenVaults({ destinationVerified: false }).failedMoveLeavesTheSourceReadable,
    ).toBe(true)
  })

  it('uses the destination chunk size and reserves nothing in advance', () => {
    const move = moveBetweenVaults({ destinationVerified: true })
    expect(move.usesTheDestinationsChunkSize).toBe(true)
    expect(move.doublesStorageDuringTheMove).toBe(true)
    expect(move.reservesTheSpaceInAdvance).toBe(false)
    expect(move.decryptsAndReEncryptsChunkByChunk).toBe(true)
  })
})
