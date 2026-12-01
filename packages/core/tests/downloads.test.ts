/** @file packages/core/tests/downloads.test.ts — the screen that shows what is downloaded (OFS-004). */
import { describe, expect, it } from 'vitest'
import {
  allIds,
  canDownloadNow,
  downloadTotals,
  removeDownloads,
  rowActions,
  sortDownloads,
  type DownloadedItem,
} from '../src/offlineuse/downloads'

const items: DownloadedItem[] = [
  { id: 'a', title: 'Algebra notes', bytes: 2_000, downloadedAt: 1 },
  { id: 'b', title: 'Cell biology', bytes: 9_000, downloadedAt: 3 },
  { id: 'c', title: 'Arabic grammar', bytes: 5_000, downloadedAt: 2 },
]

describe('sortDownloads', () => {
  it('sorts by size, largest first, by default', () => {
    expect(sortDownloads(items).map((i) => i.id)).toEqual(['b', 'c', 'a'])
  })

  it('can sort by recency and by title', () => {
    expect(sortDownloads(items, 'recent').map((i) => i.id)).toEqual(['b', 'c', 'a'])
    expect(sortDownloads(items, 'title').map((i) => i.id)).toEqual(['a', 'c', 'b'])
  })

  it('does not reorder the array it was given', () => {
    sortDownloads(items)
    expect(items.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('downloadTotals', () => {
  it('adds the sizes and labels the header', () => {
    expect(downloadTotals(items)).toEqual({
      bytes: 16_000,
      labelKey: 'a16.offline.downloads.total',
    })
    expect(downloadTotals([]).bytes).toBe(0)
  })
})

describe('removing many', () => {
  it('removes every id it is given and keeps the rest', () => {
    expect(removeDownloads(items, ['a', 'c']).map((i) => i.id)).toEqual(['b'])
    expect(removeDownloads(items, allIds(items))).toEqual([])
  })

  it('ignores an id that is not there', () => {
    expect(removeDownloads(items, ['zzz'])).toHaveLength(3)
  })
})

describe('canDownloadNow', () => {
  it('waits for wifi when the preference says wifi only', () => {
    expect(canDownloadNow({ onWifi: false, wifiOnly: true })).toEqual({
      allowed: false,
      reasonKey: 'a16.offline.downloads.wifiOnly',
    })
    expect(canDownloadNow({ onWifi: true, wifiOnly: true }).allowed).toBe(true)
    expect(canDownloadNow({ onWifi: false, wifiOnly: false }).allowed).toBe(true)
  })
})

describe('rowActions', () => {
  it('offers open, download again and remove, in that order', () => {
    expect(rowActions().map((a) => a.id)).toEqual(['open', 'download-again', 'remove'])
  })
})
