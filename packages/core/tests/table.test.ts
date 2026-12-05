/** @file packages/core/tests/table.test.ts — what each feature does with the network off (OFS-001). */
import { describe, expect, it } from 'vitest'
import {
  OFFLINE_TABLE,
  OFFLINE_TABLE_VERSION,
  everyLimitHasReason,
  helpRows,
  levelLabelKey,
  offlineFeatures,
  offlineRow,
} from '../src/offlineuse/table'

describe('OFFLINE_TABLE', () => {
  it('lists a row for every feature the interface offers', () => {
    expect(offlineFeatures()).toEqual([
      'review',
      'reading',
      'notes',
      'capture',
      'search',
      'ai',
      'sync',
      'collab',
      'marketplace',
    ])
  })

  it('gives every limit its reason and no reason to a full feature', () => {
    expect(everyLimitHasReason()).toBe(true)
    for (const row of OFFLINE_TABLE) {
      if (row.level === 'full') expect(row.reasonKey).toBeNull()
      else expect(row.reasonKey).not.toBeNull()
    }
  })

  it('has one row per feature, with no duplicates', () => {
    const ids = offlineFeatures()
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('is versioned so a release can say it changed', () => {
    expect(OFFLINE_TABLE_VERSION).toBeGreaterThanOrEqual(1)
  })
})

describe('offlineRow', () => {
  it('finds a feature', () => {
    expect(offlineRow('ai')?.level).toBe('unavailable')
    expect(offlineRow('review')?.level).toBe('full')
  })

  it('returns null for a feature that is not in the table', () => {
    expect(offlineRow('teleport')).toBeNull()
  })
})

describe('levelLabelKey', () => {
  it('has a key for each of the three levels', () => {
    expect(levelLabelKey('full')).toBe('a16.offline.level.full')
    expect(levelLabelKey('limited')).toBe('a16.offline.level.limited')
    expect(levelLabelKey('unavailable')).toBe('a16.offline.level.unavailable')
  })
})

describe('helpRows', () => {
  it('hands the help screen a copy it cannot mutate the table through', () => {
    const rows = helpRows()
    expect(rows).toHaveLength(OFFLINE_TABLE.length)
    rows.pop()
    expect(helpRows()).toHaveLength(OFFLINE_TABLE.length)
  })
})
