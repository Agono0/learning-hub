import { checkBulkIds } from './bulk-rows'
import { queryDatabase } from './query'
import { cellText, cellValue } from './properties'
import { validateView } from './views'
import { csvField } from './import-report'
import { dbAssert } from './validation'
import type { DatabaseProperty, DatabaseRow, DatabaseState, DatabaseView } from './types'

export interface ExportRow {
  group: string | null
  groupKey: string | null
  row: DatabaseRow
}
export function databaseExportRows(
  state: DatabaseState,
  view: DatabaseView,
  locale = 'en',
  rowIds?: string[],
) {
  validateView(state, view)
  if (rowIds !== undefined) {
    checkBulkIds(rowIds)
    const selected = new Set(rowIds)
    dbAssert(
      rowIds.every((id) => state.rows.some((r) => r.id === id && r.deletedAt === null)),
      'row_not_found',
      'A selected row is unavailable',
    )
    state = { ...state, rows: state.rows.filter((r) => selected.has(r.id)) }
    // Selection is explicit, including rows now hidden by filters or search.
    // Preserve saved visible properties, sort and groups, but do not filter it again.
    view = { ...view, config: { ...view.config, filter: { op: 'and', items: [] } } }
  }
  dbAssert(
    state.rows.filter((r) => r.deletedAt === null).length <= 50000,
    'export_limit',
    'Foreground export is limited to 50000 source rows',
  )
  const properties = view.config.visiblePropertyIds.map((id) =>
    state.properties.find((p) => p.id === id && p.deletedAt === null)!,
  )
  const rows: ExportRow[] = []
  for (let offset = 0; ; offset += 1000) {
    const result = queryDatabase(state, view, { locale, offset, limit: 1000 })
    if (view.config.groupBy) {
      const byId = new Map(result.rows.map((r) => [r.id, r]))
      for (const group of result.groups)
        for (const id of group.rowIds)
          rows.push({ group: group.label, groupKey: group.key, row: byId.get(id)! })
    } else for (const row of result.rows) rows.push({ group: null, groupKey: null, row })
    if (result.nextOffset === null) break
  }
  dbAssert(
    rows.length <= 50000,
    'export_limit',
    'This foreground export is limited to 50000 output rows',
  )
  if (view.config.groupBy !== null) {
    const buckets = new Map<string | null, ExportRow[]>()
    for (const row of rows) {
      const bucket = buckets.get(row.groupKey) ?? []
      bucket.push(row)
      buckets.set(row.groupKey, bucket)
    }
    return { properties, rows: [...buckets.values()].flat() }
  }
  return { properties, rows }
}
export function exportCell(row: DatabaseRow, p: DatabaseProperty, locale = 'en'): string {
  const value = cellValue(row, p)
  if (value === null) return ''
  if (p.type === 'number' || p.type === 'checkbox') return String(value)
  if (p.type === 'created_time' || p.type === 'edited_time')
    return new Date(Number(value)).toISOString()
  if (p.type === 'date' && typeof value === 'object' && !Array.isArray(value))
    return value.end ? `${value.start} / ${value.end}` : value.start
  if (p.type === 'multi_select' && Array.isArray(value))
    return value.map((id) => p.config.options?.find((o) => o.id === id)?.label ?? id).join('; ')
  return cellText(row, p, locale)
}
/** A text-safety prefix is applied to untrusted cells, never to canonical numeric cells. */
export function exportDatabaseCsv(
  state: DatabaseState,
  view: DatabaseView,
  locale = 'en',
  groupLabel = 'Group',
  rowIds?: string[],
): string {
  const { properties, rows } = databaseExportRows(state, view, locale, rowIds)
  const grouped = view.config.groupBy !== null
  const output = [
    [...(grouped ? [groupLabel] : []), ...properties.map((p) => p.name)]
      .map((s) => csvField(s))
      .join(','),
  ]
  for (const { row, group } of rows)
    output.push(
      [
        ...(grouped ? [csvField(group ?? '')] : []),
        ...properties.map((p) =>
          csvField(exportCell(row, p, locale), !['number', 'checkbox'].includes(p.type)),
        ),
      ].join(','),
    )
  return '\uFEFF' + output.join('\r\n') + '\r\n'
}
