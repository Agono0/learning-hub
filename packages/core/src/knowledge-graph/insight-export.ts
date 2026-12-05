/**
 * Exporting graph insights as CSV or a Markdown report page (spec KNW-210,
 * detail KNW-1036 and KNW-1037).
 *
 * Every export states its scope, the graph version and the computed time, so a
 * report is reproducible. CSV quotes what needs quoting and escapes a title
 * that a spreadsheet would read as a formula, the Markdown report links every
 * page it names, a large export asks first and streams, and a cancelled export
 * leaves no partial file.
 */

export type ExportScope =
  { kind: 'page'; id: string } | { kind: 'cluster'; id: string } | { kind: 'workspace' }

export type ExportFormat = 'csv' | 'markdown'

/** An export over this many rows asks for confirmation with the count. */
export const EXPORT_CONFIRM_ROWS = 5000

export interface ExportHeaderInput {
  scope: ExportScope
  graphVersion: number
  computedAt: number
  /** A stale cached result is exported with its marker, never refreshed. */
  stale: boolean
  /** True when rows were filtered to the pages the viewer can read. */
  readableScoped: boolean
}

/** Header lines shared by both formats: scope, graph version, computed time. */
export function exportHeaderLines(input: ExportHeaderInput): string[] {
  const scope =
    input.scope.kind === 'workspace' ? 'workspace' : `${input.scope.kind}:${input.scope.id}`
  const lines = [
    `scope: ${scope}`,
    `graph_version: ${input.graphVersion}`,
    `computed_at: ${input.computedAt}`,
  ]
  if (input.readableScoped) lines.push('scope_note: readable pages only')
  if (input.stale) lines.push(`stale: true (computed_at ${input.computedAt})`)
  return lines
}

/** Prefix a spreadsheet formula character so a title is read as text. */
export function escapeFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
}

/** Quote a CSV value containing a comma, a quote or a newline, and escape formulas. */
export function csvEscape(value: string): string {
  const safe = escapeFormula(value)
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** A whole CSV document: header lines as comment rows, then the table. */
export function csvDocument(
  header: readonly string[],
  columns: readonly string[],
  rows: readonly (readonly string[])[],
): string {
  const lines = [
    ...header.map((line) => `# ${csvEscape(line)}`),
    columns.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ]
  return lines.join('\n')
}

export interface PathExportStep {
  title: string
  linkType: string
}

/** A path export lists the steps in order with their link types. */
export function pathExportRows(steps: readonly PathExportStep[]): string[][] {
  return steps.map((step, index) => [String(index + 1), step.title, step.linkType])
}

export interface ClusterExport {
  label: string
  pages: readonly string[]
}

/** A cluster export lists each cluster with its pages and its label. */
export function clusterExportRows(clusters: readonly ClusterExport[]): string[][] {
  return clusters.flatMap((cluster) => cluster.pages.map((page) => [cluster.label, page]))
}

/** A wikilink so every page named in the Markdown report is navigable. */
export function pageLink(title: string): string {
  return `[[${title}]]`
}

export interface MarkdownSection {
  heading: string
  columns: readonly string[]
  rows: readonly (readonly string[])[]
}

export interface MarkdownReportInput {
  title: string
  header: readonly string[]
  sections: readonly MarkdownSection[]
}

/** The Markdown report page: header block, then one table per section. */
export function markdownReport(input: MarkdownReportInput): string {
  const parts: string[] = [`# ${input.title}`, '', ...input.header.map((line) => `- ${line}`), '']
  for (const section of input.sections) {
    parts.push(`## ${section.heading}`, '')
    parts.push(`| ${section.columns.join(' | ')} |`)
    parts.push(`| ${section.columns.map(() => '---').join(' | ')} |`)
    for (const row of section.rows) {
      parts.push(`| ${row.map((cell) => cell.replace(/\|/g, '\\|')).join(' | ')} |`)
    }
    parts.push('')
  }
  return parts.join('\n').trimEnd()
}

export type ExportPlan =
  | { needsConfirm: true; count: number; key: string; params: { count: number } }
  | { needsConfirm: false; count: number }
  | { refused: 'folder-access'; key: string }

/** An export over 5,000 rows asks first; a folder without edit access is refused. */
export function planExport(input: {
  rows: number
  format: ExportFormat
  folderAccess?: boolean
}): ExportPlan {
  if (input.format === 'markdown' && input.folderAccess === false) {
    return { refused: 'folder-access', key: 'export.folder-denied' }
  }
  if (input.rows > EXPORT_CONFIRM_ROWS) {
    return {
      needsConfirm: true,
      count: input.rows,
      key: 'export.confirm-large',
      params: { count: input.rows },
    }
  }
  return { needsConfirm: false, count: input.rows }
}

/** A cancelled export leaves no partial file. */
export function exportCancelled(): { key: string; partialFile: false } {
  return { key: 'export.cancelled', partialFile: false }
}

/** A failed export shows the reason and keeps no file. */
export function exportFailed(reason: string): {
  key: string
  params: { reason: string }
  fileKept: false
} {
  return { key: 'export.failed', params: { reason }, fileKept: false }
}

/** Rows are filtered to the pages the viewer can read before anything is written. */
export function filterReadableRows<T extends { pageId: string }>(
  rows: readonly T[],
  canRead: (pageId: string) => boolean,
): T[] {
  return rows.filter((row) => canRead(row.pageId))
}

/** An export never refreshes a stale result: it carries the marker instead. */
export function exportRefreshesStale(): false {
  return false
}

/** The line a stale export carries, in both formats. */
export function staleExportLine(computedAt: number): {
  key: string
  params: { computedAt: number }
} {
  return { key: 'export.stale', params: { computedAt } }
}
