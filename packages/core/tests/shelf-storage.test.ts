import { describe, expect, it } from 'vitest'
import {
  ANNOTATION_GRACE_DAYS,
  ZeroByteDocumentError,
  deleteAllDownloads,
  deleteWarning,
  removeDownload,
  restoreAnnotations,
  storageSummary,
} from '../src/shelf/storage'

const rows = [
  { id: 'a', bytes: 1000, hasDownload: true, annotations: 3 },
  { id: 'b', bytes: 500, hasDownload: false, annotations: 1 },
]

describe('shelf storage (SHL-005, SHL-008)', () => {
  it('totals what is there and what could be freed', () => {
    const summary = storageSummary(rows)
    expect(summary.totalBytes).toBe(1500)
    expect(summary.downloadableBytes).toBe(1000)
    expect(summary.rows.map((r) => r.id)).toEqual(['a', 'b'])
  })

  it('zero_byte_rejected', () => {
    expect(() =>
      storageSummary([{ id: 'z', bytes: 0, hasDownload: true, annotations: 0 }]),
    ).toThrow(ZeroByteDocumentError)
  })

  it('remove_keeps_annotations_30d', () => {
    const removed = removeDownload(rows, 'a')
    expect(removed.freedBytes).toBe(1000)
    expect(removed.keptAnnotations).toBe(3)
    expect(removed.rows[0]!.annotations).toBe(3)
    expect(removed.rows[0]!.hasDownload).toBe(false)
  })

  it('restores annotations inside the grace period and refuses after it', () => {
    const removedAt = Date.parse('2026-12-01T00:00:00Z')
    expect(restoreAnnotations({ annotations: 3, removedAt }, removedAt + 86_400_000)).toEqual({
      restored: 3,
      expired: false,
    })
    const late = removedAt + (ANNOTATION_GRACE_DAYS + 1) * 86_400_000
    expect(restoreAnnotations({ annotations: 3, removedAt }, late)).toEqual({
      restored: 0,
      expired: true,
    })
  })

  it('frees everything downloaded and keeps every note', () => {
    const all = deleteAllDownloads(rows)
    expect(all.freedBytes).toBe(1000)
    expect(all.keptAnnotations).toBe(4)
  })

  it('warns with the count, the bytes and the notes it will keep', () => {
    expect(deleteWarning(rows, ['a']).params).toEqual({
      count: '1',
      bytes: '1000',
      annotations: '3',
    })
  })
})
