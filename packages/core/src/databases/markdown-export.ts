import { databaseExportRows, exportCell } from './csv-export'
import type { DatabaseState, DatabaseView } from './types'
function escapeCell(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r\n|\r|\n/g, '<br>')
}
export function exportDatabaseMarkdown(
  state: DatabaseState,
  view: DatabaseView,
  locale = 'en',
  rowIds?: string[],
): string {
  const { properties, rows } = databaseExportRows(state, view, locale, rowIds)
  const header = `| ${properties.map((p) => escapeCell(p.name)).join(' | ')} |\n| ${properties.map(() => '---').join(' | ')} |`
  const groups = new Map<string | null, { label: string | null; lines: string[] }>()
  for (const { row, group, groupKey } of rows) {
    const bucket = groups.get(groupKey) ?? { label: group, lines: [] }
    const lines = bucket.lines
    lines.push(
      `| ${properties.map((p) => escapeCell(p.type === 'checkbox' ? (row.values[p.id] === true ? '[x]' : row.values[p.id] === false ? '[ ]' : '') : exportCell(row, p, locale))).join(' | ')} |`,
    )
    groups.set(groupKey, bucket)
  }
  if (!groups.size) return header + '\n'
  return (
    [...groups]
      .map(
        ([, { label: group, lines }]) =>
          (group === null ? '' : `### ${escapeCell(group)}\n\n`) + header + '\n' + lines.join('\n'),
      )
      .join('\n\n') + '\n'
  )
}
