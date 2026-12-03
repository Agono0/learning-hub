/**
 * How fresh the search index is (spec 09 COL-122): the write window, the freshness line, the version
 * bump that forces a rebuild, the chunked idempotent rebuild, and a failed index write that leaves
 * the content write alone.
 */
import { describe, expect, it } from 'vitest'
import {
  FRESHNESS_LAG_MS,
  INDEX_SCHEMA_VERSION,
  INDEX_WRITE_WINDOW_MS,
  freshnessLine,
  indexFailureLeavesContent,
  indexedWithinWindow,
  needsRebuild,
} from '../src/search/index-freshness'
import {
  REBUILD_CHUNK_SIZE,
  chunkRows,
  deleteRemovesRows,
  dumpKey,
  indexIsPerDevice,
  rebuildProgress,
  restoreReindexes,
  sameDump,
  type IndexDumpRow,
} from '../src/search/rebuild'

const now = 1_700_000_000_000
const row = (blockId: string, text = 'x'): IndexDumpRow => ({
  pageId: 'p1',
  blockId,
  kind: 'block',
  text,
  updatedAt: now,
})

describe('the write window', () => {
  it('indexes a local edit within two seconds', () => {
    expect(INDEX_WRITE_WINDOW_MS).toBe(2_000)
    expect(indexedWithinWindow({ writtenAtMs: now, indexedAtMs: now })).toBe(true)
    expect(indexedWithinWindow({ writtenAtMs: now, indexedAtMs: now + 2_000 })).toBe(true)
    expect(indexedWithinWindow({ writtenAtMs: now, indexedAtMs: now + 2_001 })).toBe(false)
    expect(indexedWithinWindow({ writtenAtMs: now, indexedAtMs: null })).toBe(false)
  })
})

describe('the freshness line', () => {
  it('stays quiet while the index keeps up', () => {
    expect(
      freshnessLine({ lastIndexedAtMs: now, lastContentChangeAtMs: now, nowMs: now }),
    ).toBeNull()
    expect(
      freshnessLine({
        lastIndexedAtMs: now,
        lastContentChangeAtMs: now + FRESHNESS_LAG_MS,
        nowMs: now,
      }),
    ).toBeNull()
    expect(
      freshnessLine({ lastIndexedAtMs: null, lastContentChangeAtMs: now, nowMs: now }),
    ).toBeNull()
    expect(
      freshnessLine({ lastIndexedAtMs: now, lastContentChangeAtMs: null, nowMs: now }),
    ).toBeNull()
  })

  it('says how old it is once the content is more than a minute ahead', () => {
    const line = freshnessLine({
      lastIndexedAtMs: now,
      lastContentChangeAtMs: now + FRESHNESS_LAG_MS + 1,
      nowMs: now + 180_000,
    })
    expect(line).toEqual({ code: 'search.index-stale', indexedAtMs: now, ageMs: 180_000 })
  })
})

describe('the index shape', () => {
  it('rebuilds when the stored version is not the current one', () => {
    expect(INDEX_SCHEMA_VERSION).toBe(1)
    expect(needsRebuild(null)).toBe(true)
    expect(needsRebuild(INDEX_SCHEMA_VERSION)).toBe(false)
    expect(needsRebuild(INDEX_SCHEMA_VERSION - 1)).toBe(true)
    expect(needsRebuild(2, 2)).toBe(false)
  })

  it('keeps the content when an index write fails', () => {
    expect(indexFailureLeavesContent({ contentWritten: true })).toEqual({
      contentKept: true,
      rebuildRequired: true,
    })
  })
})

describe('a rebuild', () => {
  it('runs in chunks so it never blocks the app', () => {
    expect(REBUILD_CHUNK_SIZE).toBe(500)
    const rows = Array.from({ length: 7 }, (_, i) => i)
    expect(chunkRows(rows, 3)).toEqual([[0, 1, 2], [3, 4, 5], [6]])
    expect(chunkRows([], 3)).toEqual([])
    expect(chunkRows(rows, 0)).toEqual([rows])
  })

  it('reports progress as a whole percent', () => {
    expect(rebuildProgress({ done: 0, total: 0 })).toEqual({ done: 0, total: 0, percent: 100 })
    expect(rebuildProgress({ done: 50, total: 200 })).toEqual({ done: 50, total: 200, percent: 25 })
    expect(rebuildProgress({ done: 999, total: 200 })).toEqual({
      done: 200,
      total: 200,
      percent: 100,
    })
  })

  it('produces the same index twice for the same content', () => {
    const first = [row('b1'), row('b2', 'other')]
    const second = [row('b2', 'other'), row('b1')]
    expect(sameDump(first, second)).toBe(true)
    expect(sameDump(first, [row('b1')])).toBe(false)
    expect(sameDump([], [])).toBe(true)
    expect(dumpKey(row('b1'))).toContain('b1')
  })

  it('is per device, and follows deletes and restores', () => {
    expect(indexIsPerDevice()).toBe(true)
    expect(deleteRemovesRows()).toBe(true)
    expect(restoreReindexes()).toBe(true)
  })
})
