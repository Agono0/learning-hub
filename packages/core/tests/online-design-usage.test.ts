/** Aggregated design usage (MKT-504). */
import { describe, expect, it } from 'vitest'
import {
  MIN_GROUP_SIZE,
  USAGE_COLUMNS,
  USAGE_REFRESH_MS,
  afterDeletion,
  shouldRefresh,
  usageCsv,
  usageReport,
} from '../src/online/design-usage'

const NOW = Date.parse('2026-12-01T00:00:00Z')

const rows = [
  { itemId: 'calm', installs: 12, activeUsers: 9 },
  { itemId: 'quiet', installs: 2, activeUsers: 1 },
]

describe('the report', () => {
  it('shows counts only when the group is big enough', () => {
    const report = usageReport(rows, NOW)
    expect(report.rows[0]).toEqual({
      itemId: 'calm',
      installs: 12,
      activeUsers: 9,
      masked: false,
      label: null,
    })
    expect(report.rows[1]).toEqual({
      itemId: 'quiet',
      installs: null,
      activeUsers: null,
      masked: true,
      label: 'fewer_than_five',
    })
    expect(MIN_GROUP_SIZE).toBe(5)
  })

  it('is aggregated per item with an update time', () => {
    const report = usageReport(rows, NOW)
    expect(report.aggregation).toBe('per_item')
    expect(report.updatedAt).toBe(NOW)
  })

  it('carries no member, handle or device field', () => {
    const report = usageReport(rows, NOW)
    const keys = Object.keys(report.rows[0])
    expect(keys).toEqual(['itemId', 'installs', 'activeUsers', 'masked', 'label'])
  })

  it('refreshes at most once a day', () => {
    expect(shouldRefresh(null, NOW)).toBe(true)
    expect(shouldRefresh(NOW, NOW + 3_600_000)).toBe(false)
    expect(shouldRefresh(NOW, NOW + USAGE_REFRESH_MS)).toBe(true)
  })

  it('drops a deleted item from future reports', () => {
    const report = afterDeletion(usageReport(rows, NOW), 'calm')
    expect(report.rows.map((row) => row.itemId)).toEqual(['quiet'])
  })
})

describe('the export', () => {
  it('masks in the csv exactly as the table does', () => {
    const csv = usageCsv(usageReport(rows, NOW))
    const lines = csv.split('\n')
    expect(lines[0]).toBe(USAGE_COLUMNS.join(','))
    expect(lines[1]).toBe('calm,12,9,false')
    expect(lines[2]).toBe('quiet,fewer_than_five,fewer_than_five,true')
  })
})
