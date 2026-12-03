/** Attachment bytes nothing points at: the pure plan half (spec 22.9 REL-1001). */
import { describe, expect, it } from 'vitest'
import {
  BLOB_SCAN_ROW_LIMIT,
  EMPTY_BLOB_FINDINGS,
  ORPHAN_BLOB_LIMIT,
  fileIdsInText,
  formatBytes,
  planBlobReclaim,
  summarizeOrphanBlobs,
  type BlobFindings,
  type OrphanBlob,
} from '../src/integrity/orphan-blobs'

const blob = (hash: string, bytes: number, fileIds: string[] = []): OrphanBlob => ({
  hash,
  bytes,
  fileIds,
})

/** Findings with the totals filled in from the listed blobs, unless a case sets them. */
const findings = (over: Partial<BlobFindings> = {}): BlobFindings => {
  const merged = { ...EMPTY_BLOB_FINDINGS, ...over }
  return {
    ...merged,
    totalBlobs: over.totalBlobs ?? merged.orphans.length,
    totalBytes: over.totalBytes ?? merged.orphans.reduce((sum, item) => sum + item.bytes, 0),
  }
}

describe('fileIdsInText', () => {
  it('reads attachment ids out of a body and dedupes them', () => {
    const text = JSON.stringify({
      blocks: [
        { type: 'image', props: { src: 'lh-file:abc123', alt: 'a' } },
        { type: 'paragraph', text: 'again ![](lh-file:abc123) and ![](lh-file:zzz-9)' },
        { type: 'paragraph', text: 'a normal link [x](https://example.com/lh-file:nope)' },
      ],
    })
    expect(fileIdsInText(text)).toEqual(['abc123', 'zzz-9'])
  })

  it('finds nothing in text that names no attachment', () => {
    expect(fileIdsInText('')).toEqual([])
    expect(fileIdsInText('just a note about files')).toEqual([])
    // A bare scheme with no id is not an attachment.
    expect(fileIdsInText('lh-file:')).toEqual([])
  })
})

describe('summarizeOrphanBlobs', () => {
  it('adds the bytes and counts the blobs it would free', () => {
    const summary = summarizeOrphanBlobs(
      findings({
        orphans: [blob('a', 10), blob('b', 32)],
        brokenRefs: [{ pageId: 'p', fileId: 'f', reason: 'file-deleted' }],
      }),
    )
    expect(summary).toEqual({
      blobs: 2,
      bytes: 42,
      brokenRefs: 1,
      scanIncomplete: false,
      reachedLimit: false,
    })
  })

  it('reports an empty scan as empty rather than as clean by luck', () => {
    expect(summarizeOrphanBlobs(EMPTY_BLOB_FINDINGS)).toEqual({
      blobs: 0,
      bytes: 0,
      brokenRefs: 0,
      scanIncomplete: false,
      reachedLimit: false,
    })
  })
})

describe('planBlobReclaim', () => {
  it('takes the largest blobs first and says what it left behind', () => {
    const plan = planBlobReclaim(
      findings({
        orphans: [blob('small', 5, ['f1']), blob('big', 900, ['f2', 'f3']), blob('mid', 40)],
      }),
      2,
    )
    expect(plan.hashes).toEqual(['big', 'mid'])
    expect(plan.fileIds).toEqual(['f2', 'f3'])
    expect(plan.bytes).toBe(940)
    expect(plan.deferred).toBe(1)
    expect(plan.refused).toBeNull()
    expect(plan.record).toHaveLength(2)
    expect(plan.record[0]).toContain('900 bytes')
  })

  it('plans nothing when the scan was truncated, and says why', () => {
    const plan = planBlobReclaim(
      findings({ orphans: [blob('a', 100)], scanIncomplete: true }),
      ORPHAN_BLOB_LIMIT,
    )
    expect(plan).toEqual({
      hashes: [],
      fileIds: [],
      bytes: 0,
      deferred: 0,
      record: [],
      refused: 'scan-incomplete',
    })
  })

  it('plans nothing when there is nothing to reclaim', () => {
    const plan = planBlobReclaim(EMPTY_BLOB_FINDINGS)
    expect(plan.hashes).toEqual([])
    expect(plan.bytes).toBe(0)
    expect(plan.deferred).toBe(0)
    expect(plan.refused).toBeNull()
  })

  it('never plans more than the cap, and counts what the cap left from everything found', () => {
    const orphans = Array.from({ length: 5 }, (_, i) => blob(`h${i}`, 10 + i))
    expect(planBlobReclaim(findings({ orphans }), 0)).toMatchObject({ hashes: [], deferred: 5 })
    expect(planBlobReclaim(findings({ orphans }), -3).hashes).toEqual([])
    expect(planBlobReclaim(findings({ orphans }), 3)).toMatchObject({ deferred: 2 })
    expect(planBlobReclaim(findings({ orphans })).hashes).toHaveLength(5)
    expect(ORPHAN_BLOB_LIMIT).toBeLessThan(BLOB_SCAN_ROW_LIMIT)
  })

  it('reports a run that freed everything as leaving nothing behind', () => {
    const plan = planBlobReclaim(findings({ orphans: [blob('a', 1), blob('b', 2)] }))
    expect(plan.deferred).toBe(0)
    expect(plan.bytes).toBe(3)
  })
})

describe('formatBytes', () => {
  it('reads like a person would say it', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(-1)).toBe('0 B')
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB')
  })
})
