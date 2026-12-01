import { describe, expect, it } from 'vitest'

import {
  CAPS,
  CAPS_VERSION,
  LIMITS_TEXT,
  SIZE_REFUSALS,
  attachmentCheck,
  bodyCheck,
  byteCost,
  capLimit,
  capVersionChanges,
  capsTable,
  chunkCheck,
  chunkPlan,
  ciphertextCheck,
  everyCodeCarriesNumbers,
  flatImport,
  largeRecordActions,
  limitsText,
  lowerCap,
  manifestSplit,
  manifestTruncationCheck,
  pruneVersions,
  pruningKeepsCurrentAndPinned,
  raiseCap,
  resumeChunks,
  retiredCodes,
  sizeRefusal,
  sizeRefusalEntry,
  treeCapsArePerVault,
  treeDepthCheck,
  treeNodeCheck,
} from '../src/private-vault/limits'

const MIB = 1024 * 1024
const DAY = 24 * 60 * 60 * 1000

describe('one record and one ciphertext', () => {
  it('caps the body at four mebibytes and the ciphertext one kibibyte above it', () => {
    expect(capLimit('bodyBytes')).toBe(4 * MIB)
    expect(capLimit('ciphertextBytes')).toBe(4 * MIB + 1024)
    expect(CAPS.caps.ciphertextBytes.limit - CAPS.caps.bodyBytes.limit).toBe(1024)
  })

  it('passes exactly at the cap and refuses one byte over, for both caps', () => {
    expect(bodyCheck(4 * MIB).allowed).toBe(true)
    const bodyOver = bodyCheck(4 * MIB + 1)
    expect(bodyOver.allowed).toBe(false)
    expect(bodyOver.refusal?.code).toBe('record_too_large')
    expect(bodyOver.refusal?.limit).toBe(4 * MIB)
    expect(bodyOver.refusal?.observed).toBe(4 * MIB + 1)
    expect(ciphertextCheck(4 * MIB + 1024).allowed).toBe(true)
    expect(ciphertextCheck(4 * MIB + 1025).allowed).toBe(false)
  })

  it('counts bytes, so Arabic text costs two bytes a letter', () => {
    expect(byteCost('abc')).toEqual({ bytes: 3, characters: 3, twoBytesPerArabic: true })
    expect(byteCost('مرحبا')).toEqual({ bytes: 10, characters: 5, twoBytesPerArabic: true })
  })

  it('keeps an over-cap record readable, exportable and splittable', () => {
    expect(largeRecordActions()).toEqual({
      readable: true,
      exportable: true,
      splittable: true,
      deleted: false,
    })
  })
})

describe('attachments and chunking', () => {
  it('caps an attachment at a hundred mebibytes and refuses over it', () => {
    expect(capLimit('attachmentBytes')).toBe(100 * MIB)
    expect(attachmentCheck(100 * MIB).allowed).toBe(true)
    expect(attachmentCheck(100 * MIB + 1).refusal?.code).toBe('attachment_too_large')
  })

  it('splits into mebibyte chunks under one key with an iv each', () => {
    expect(chunkPlan(3 * MIB)).toEqual({
      chunks: 3,
      chunkBytes: MIB,
      ownIvPerChunk: true,
      oneKey: true,
      missingChunkDetectableByIndex: true,
    })
    expect(chunkPlan(0).chunks).toBe(1)
  })

  it('refuses a chunk over the chunk cap and a set that does not match the header', () => {
    expect(chunkCheck(MIB).allowed).toBe(true)
    expect(chunkCheck(MIB + 1).refusal?.code).toBe('chunk_too_large')
    const incomplete = resumeChunks({ declared: 3, present: [0, 1, 3] })
    expect(incomplete.incomplete).toBe(true)
    expect(incomplete.refusal?.code).toBe('chunks_incomplete')
  })

  it('sends exactly the missing chunk on a resume', () => {
    expect(resumeChunks({ declared: 4, present: [0, 1, 3] }).send).toEqual([2])
    expect(resumeChunks({ declared: 2, present: [0, 1] }).send).toEqual([])
  })
})

describe('the sync manifest cap', () => {
  it('keeps one manifest under both caps and splits by collection over them', () => {
    expect(capLimit('manifestBytes')).toBe(16 * MIB)
    expect(capLimit('manifestItems')).toBe(10_000)
    const single = manifestSplit({
      items: 10_000,
      bytes: 16 * MIB,
      collections: [{ id: 'c1', items: 10_000, bytes: 16 * MIB }],
    })
    expect(single.manifests).toBe(1)
    const split = manifestSplit({
      items: 10_001,
      bytes: 1024,
      collections: [
        { id: 'c1', items: 9_000, bytes: 1024 },
        { id: 'c2', items: 1_001, bytes: 1024 },
      ],
    })
    expect(split.manifests).toBe(2)
    expect(split.byCollection).toBe(true)
    expect(split.idsUnchanged).toBe(true)
    expect(split.refusal).toBeNull()
  })

  it('names the collection that is too large even after splitting', () => {
    const result = manifestSplit({
      items: 20_000,
      bytes: 40 * MIB,
      collections: [{ id: 'big', items: 20_000, bytes: 40 * MIB }],
    })
    expect(result.refusal?.code).toBe('manifest_too_large')
    expect(result.cause).toBe('big')
  })

  it('refuses a truncated manifest instead of reading it as a smaller vault', () => {
    expect(manifestTruncationCheck({ declared: 10, present: 10 }).readable).toBe(true)
    const truncated = manifestTruncationCheck({ declared: 10, present: 9 })
    expect(truncated.readable).toBe(false)
    expect(truncated.refusal?.code).toBe('manifest_too_large')
  })
})

describe('version history and its cap', () => {
  const versions = (count: number, now: number) =>
    Array.from({ length: count }, (_, index) => ({
      seq: index + 1,
      createdAt: now - index * 1000,
      pinned: false,
    }))

  it('drops exactly one version on the two hundred and first save', () => {
    const now = 1_000_000_000_000
    const result = pruneVersions({ versions: versions(201, now), now })
    expect(result.droppedForCount).toEqual([1])
    expect(result.kept).toHaveLength(200)
    expect(result.notice?.dropped).toBe(1)
  })

  it('drops a version older than ninety days even under the count cap', () => {
    const now = 1_000_000_000_000
    const result = pruneVersions({
      versions: [
        { seq: 1, createdAt: now - 91 * DAY, pinned: false },
        { seq: 2, createdAt: now - 89 * DAY, pinned: false },
      ],
      now,
    })
    expect(result.droppedForAge).toEqual([1])
    expect(result.kept.map((version) => version.seq)).toEqual([2])
  })

  it('keeps a pinned version through both rules', () => {
    const now = 1_000_000_000_000
    const list = versions(201, now)
    list[0] = { seq: 1, createdAt: now - 400 * DAY, pinned: true }
    const result = pruneVersions({ versions: list, now })
    expect(result.kept.some((version) => version.seq === 1)).toBe(true)
    expect(result.droppedForAge).not.toContain(1)
    expect(result.dropped).toHaveLength(1)
  })

  it('leaves the current record and its id alone', () => {
    expect(pruningKeepsCurrentAndPinned()).toEqual({
      currentUnaffected: true,
      pinnedExempt: true,
      idsStable: true,
    })
  })
})

describe('trees, depth and node counts', () => {
  it('refuses depth thirty three and names the deepest node', () => {
    expect(capLimit('treeDepth')).toBe(32)
    expect(treeDepthCheck({ movingDepth: 32, deepestLabel: 'Deep' }).allowed).toBe(true)
    const refused = treeDepthCheck({ movingDepth: 33, deepestLabel: 'Deep' })
    expect(refused.allowed).toBe(false)
    expect(refused.refusal?.code).toBe('depth_exceeded')
    expect(refused.refusal?.node).toBe('Deep')
  })

  it('refuses the node that would pass a hundred thousand and shows the count', () => {
    expect(treeNodeCheck(100_000).allowed).toBe(true)
    const refused = treeNodeCheck(100_001)
    expect(refused.refusal?.code).toBe('nodes_exceeded')
    expect(refused.refusal?.observed).toBe(100_001)
  })

  it('counts nodes per vault, not per collection', () => {
    expect(treeCapsArePerVault()).toEqual({ perVault: true, perCollection: false })
  })

  it('imports an over-cap tree flat with a report line instead of failing', () => {
    expect(flatImport({ nodes: 50 }).flat).toBe(false)
    const over = flatImport({ nodes: 150_000 })
    expect(over.imported).toBe(true)
    expect(over.flat).toBe(true)
    expect(over.reportLine).toEqual({ key: 'vault.limit.importedFlat', nodes: 150_000 })
  })
})

describe('refusal codes for size', () => {
  it('lists eight codes, each with a limit and a next step', () => {
    expect(SIZE_REFUSALS).toHaveLength(8)
    expect(everyCodeCarriesNumbers()).toBe(true)
    expect(retiredCodes()).toEqual([])
  })

  it('carries the limit and the observed value in every refusal', () => {
    const refusal = sizeRefusal('record_too_large', 4.2 * MIB)
    expect(refusal.limit).toBe(4 * MIB)
    expect(refusal.observed).toBeCloseTo(4.2 * MIB)
    expect(refusal.unit).toBe('bytes')
    expect(refusal.nextStep).toBe('split')
    expect(refusal.line).toEqual({ key: 'vault.limit.refused', code: 'record_too_large' })
  })

  it('maps each code to its own cap and next step', () => {
    expect(sizeRefusalEntry('insufficient_space').nextStep).toBe('freeSpace')
    expect(sizeRefusalEntry('depth_exceeded').nextStep).toBe('moveToFlat')
    expect(sizeRefusalEntry('chunks_incomplete').cap).toBe('chunkBytes')
  })
})

describe('the numbers are ours and they are versioned', () => {
  it('keeps every cap in one table with a version and a reason', () => {
    const table = capsTable()
    expect(table.version).toBe(CAPS_VERSION)
    expect(table.version).toBe('caps_v1')
    expect(table.keys.length).toBe(11)
    expect(table.allHaveReason).toBe(true)
  })

  it('raises a cap without a migration and lowers one with a report', () => {
    expect(raiseCap({ key: 'bodyBytes', limit: 8 * MIB })).toEqual({
      needsMigration: false,
      readersSafe: true,
    })
    const lowered = lowerCap({ key: 'bodyBytes', limit: 2 * MIB, overCount: 12 })
    expect(lowered.affected).toBe(12)
    expect(lowered.reportLine).toEqual({
      key: 'vault.limit.loweredCap',
      key2: 'bodyBytes',
      affected: 12,
    })
    expect(lowered.deletesNothing).toBe(true)
    expect(lowered.refusesNewWrites).toBe(true)
  })

  it('changes only the messages when the table version changes', () => {
    expect(capVersionChanges()).toEqual({ messages: true, storedData: false, ids: false })
  })
})

describe('what a cap does not promise', () => {
  it('states five limits and nothing more', () => {
    expect(LIMITS_TEXT).toHaveLength(5)
    expect(limitsText()).toEqual([...LIMITS_TEXT])
    expect(LIMITS_TEXT).toContain('aCapIsNotAPerformanceTarget')
    expect(LIMITS_TEXT).toContain('aCapDoesNotBoundTotalVaultSize')
  })
})
