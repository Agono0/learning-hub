/**
 * DBS-331 grouped grid, as a layout decision. A grouped table shows one header
 * per group and that group's rows under it, in the view's group order; a
 * collapsed group keeps its header and hides its rows. Nothing here reads or
 * writes storage, so the same list drives rendering and keyboard movement.
 */
import type { DatabaseRow, QueryResult } from './types'

export interface GridGroupItem {
  kind: 'group'
  key: string | null
  label: string
  count: number
}

export interface GridDataItem {
  kind: 'row'
  row: DatabaseRow
}

export type GridItem = GridGroupItem | GridDataItem

/** A stable id for a group key, including the no-value group. */
export function groupId(key: string | null): string {
  return key ?? ''
}

/**
 * The rows of a grouped table in display order. Rows that the result no longer
 * holds (a page boundary moved under the reader) are skipped rather than shown
 * empty.
 */
export function groupedGridRows(
  result: QueryResult,
  collapsed: readonly string[] = [],
): GridItem[] {
  const items: GridItem[] = []
  for (const group of result.groups) {
    items.push({
      kind: 'group',
      key: group.key,
      label: group.label,
      count: group.rowIds.length,
    })
    if (collapsed.includes(groupId(group.key))) continue
    for (const rowId of group.rowIds) {
      const row = result.rows.find((r) => r.id === rowId)
      if (row) items.push({ kind: 'row', row })
    }
  }
  return items
}

/** True when the group is collapsed (DBS-148). */
export function isGroupCollapsed(collapsed: readonly string[], key: string | null): boolean {
  return collapsed.includes(groupId(key))
}

/** Collapse or expand one group, returning a new list so the caller's state is not mutated. */
export function toggleCollapsedGroup(collapsed: readonly string[], key: string | null): string[] {
  const id = groupId(key)
  return collapsed.includes(id) ? collapsed.filter((entry) => entry !== id) : [...collapsed, id]
}

/** The row ids a grouped table shows, in display order. */
export function groupedRowIds(result: QueryResult, collapsed: readonly string[] = []): string[] {
  return groupedGridRows(result, collapsed).flatMap((item) =>
    item.kind === 'row' ? [item.row.id] : [],
  )
}
