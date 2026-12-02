import { describe, expect, it } from 'vitest'
import {
  STORAGE_BUCKETS,
  storageBreakdown,
  type MeasuredStorageEntry,
} from '../src/focus/storage-breakdown'

/**
 * 08.39 AMB-3700 rule 2: the storage the app uses is shown split into packs,
 * records and cache, with a total.
 */
describe('storage breakdown', () => {
  it('splits measured bytes into the three buckets and totals them', () => {
    const entries: MeasuredStorageEntry[] = [
      { bucket: 'packs', bytes: 8 * 1024 * 1024 },
      { bucket: 'packs', bytes: 1024 },
      { bucket: 'records', bytes: 4096 },
      { bucket: 'cache', bytes: 2048 },
    ]
    expect(storageBreakdown(entries)).toEqual({
      packs: 8 * 1024 * 1024 + 1024,
      records: 4096,
      cache: 2048,
      total: 8 * 1024 * 1024 + 1024 + 4096 + 2048,
    })
  })

  it('has exactly the three buckets the entry names', () => {
    expect([...STORAGE_BUCKETS]).toEqual(['packs', 'records', 'cache'])
  })

  it('gives zeros for no measurements rather than throwing', () => {
    expect(storageBreakdown([])).toEqual({ packs: 0, records: 0, cache: 0, total: 0 })
  })

  it('ignores a measurement that is not a finite positive number', () => {
    const broken = [
      { bucket: 'packs', bytes: -1 },
      { bucket: 'records', bytes: Number.NaN },
      { bucket: 'cache', bytes: Number.POSITIVE_INFINITY },
      { bucket: 'cache', bytes: 0 },
      { bucket: 'records', bytes: 100 },
    ] as MeasuredStorageEntry[]
    expect(storageBreakdown(broken)).toEqual({ packs: 0, records: 100, cache: 0, total: 100 })
  })

  it('keeps the total equal to the sum of the buckets', () => {
    const entries: MeasuredStorageEntry[] = [
      { bucket: 'cache', bytes: 7 },
      { bucket: 'records', bytes: 11 },
    ]
    const b = storageBreakdown(entries)
    expect(b.total).toBe(b.packs + b.records + b.cache)
  })
})
