/**
 * Pure helpers for grid paste and fill (DBS-228): turn an anchor cell and the
 * visible order of rows and columns into the request the cells route expects.
 * No React and no fetch, so node tests can cover them.
 */
import type { DatabaseImportIssue } from '@learning-hub/core/databases/import-report'
import { csvField } from '@learning-hub/core/databases/import-report'
import type { GridWriteBody } from './databases-api'

export interface GridAnchor {
  rowId: string
  propertyId: string
}

/** A single value pastes normally into the cell editor; only a range takes the grid path. */
export function isRangePaste(text: string): boolean {
  return /[\t\n\r]/.test(text.replace(/\r?\n$/, ''))
}

/** Paste from the anchor cell right and down, over the visible rows and columns. */
export function pasteBody(
  text: string,
  anchor: GridAnchor,
  rowIds: string[],
  propertyIds: string[],
): GridWriteBody | null {
  const r = rowIds.indexOf(anchor.rowId),
    c = propertyIds.indexOf(anchor.propertyId)
  if (r < 0 || c < 0) return null
  // Only as many rows as the paste has lines are needed; extra lines append rows.
  const lines = text.replace(/\r?\n$/, '').split(/\r?\n/).length
  return {
    op: 'paste',
    text,
    rowIds: rowIds.slice(r, r + lines),
    propertyIds: propertyIds.slice(c),
  }
}

/** Fill from the anchor to `target`, straight down or straight across; a diagonal fills down. */
export function fillBody(
  anchor: GridAnchor,
  target: GridAnchor,
  rowIds: string[],
  propertyIds: string[],
  series: boolean,
): GridWriteBody | null {
  const r = rowIds.indexOf(anchor.rowId),
    tr = rowIds.indexOf(target.rowId),
    c = propertyIds.indexOf(anchor.propertyId),
    tc = propertyIds.indexOf(target.propertyId)
  if (r < 0 || c < 0 || tr < 0 || tc < 0) return null
  if (tr > r)
    return {
      op: 'fill',
      direction: 'down',
      rowIds: rowIds.slice(r, tr + 1),
      propertyIds: [anchor.propertyId],
      series,
    }
  if (tc > c)
    return {
      op: 'fill',
      direction: 'right',
      rowIds: [anchor.rowId],
      propertyIds: propertyIds.slice(c, tc + 1),
      series,
    }
  return null
}

/** The unread cells as a small CSV the user can open in a spreadsheet. */
export function gridIssuesCsv(issues: DatabaseImportIssue[]): string {
  return (
    '\uFEFF' +
    [
      ['row', 'column', 'value', 'reason'].join(','),
      ...issues.map((i) => [i.row, i.column, csvField(i.raw), i.reason].join(',')),
    ].join('\r\n')
  )
}
