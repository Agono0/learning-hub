/**
 * Aggregated design usage for workspace admins (MKT-504).
 *
 * AS BUILT: the admin library list and its CSV stay in online/library-governance.ts and workspace
 * membership in workspaces/scope.ts. This module adds the usage report: the minimum group size, the
 * shape that has no per member rows, the daily update ceiling and the export.
 */

/** Rule 1: a count smaller than this is never shown exactly. */
export const MIN_GROUP_SIZE = 5

/** Rule 3: aggregates refresh at most once a day. */
export const USAGE_REFRESH_MS = 24 * 60 * 60 * 1000

export interface UsageRow {
  itemId: string
  installs: number
  activeUsers: number
}

export interface UsageReportRow {
  itemId: string
  installs: number | null
  activeUsers: number | null
  /** Rule 4: shown instead of a number when the group is too small. */
  masked: boolean
  label: 'fewer_than_five' | null
}

export interface UsageReport {
  rows: UsageReportRow[]
  updatedAt: number
  /** Rule 2 and rule 7: the report has no member rows, handles or device identifiers. */
  aggregation: 'per_item'
}

function mask(value: number): { value: number | null; masked: boolean } {
  return value < MIN_GROUP_SIZE ? { value: null, masked: true } : { value, masked: false }
}

/** Rules 1, 2, 4 and 7: aggregated per item, masked under the group size, nothing per member. */
export function usageReport(rows: readonly UsageRow[], updatedAt: number): UsageReport {
  return {
    aggregation: 'per_item',
    updatedAt,
    rows: rows.map((row) => {
      const installs = mask(row.installs)
      const active = mask(row.activeUsers)
      const masked = installs.masked || active.masked
      return {
        itemId: row.itemId,
        installs: installs.value,
        activeUsers: active.value,
        masked,
        label: masked ? ('fewer_than_five' as const) : null,
      }
    }),
  }
}

/** Rule 3: the report refreshes at most once a day and shows when it last did. */
export function shouldRefresh(lastUpdatedAt: number | null, now: number): boolean {
  if (lastUpdatedAt === null) return true
  return now - lastUpdatedAt >= USAGE_REFRESH_MS
}

/** Rule 6: a deleted item leaves future reports; past totals stay in the audit log. */
export function afterDeletion(report: UsageReport, itemId: string): UsageReport {
  return { ...report, rows: report.rows.filter((row) => row.itemId !== itemId) }
}

export const USAGE_COLUMNS = ['itemId', 'installs', 'activeUsers', 'masked'] as const

/** Rule 5: the CSV follows the same masking, so an export cannot leak what the table hides. */
export function usageCsv(report: UsageReport): string {
  const cell = (row: UsageReportRow, column: (typeof USAGE_COLUMNS)[number]): string => {
    if (column === 'masked') return row.masked ? 'true' : 'false'
    const value = row[column]
    return value === null ? 'fewer_than_five' : String(value)
  }
  const header = USAGE_COLUMNS.join(',')
  const lines = report.rows.map((row) => USAGE_COLUMNS.map((column) => cell(row, column)).join(','))
  return [header, ...lines].join('\n')
}
