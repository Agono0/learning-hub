import { describe, expect, it } from 'vitest'
import {
  EXPORT_CONFIRM_ROWS,
  clusterExportRows,
  csvDocument,
  csvEscape,
  escapeFormula,
  exportCancelled,
  exportFailed,
  exportHeaderLines,
  exportRefreshesStale,
  filterReadableRows,
  markdownReport,
  pageLink,
  pathExportRows,
  planExport,
  staleExportLine,
} from '../src/knowledge-graph/insight-export'

const header = {
  scope: { kind: 'workspace' as const },
  graphVersion: 7,
  computedAt: 1000,
  stale: false,
  readableScoped: false,
}

describe('export header', () => {
  it('states scope, graph version and computed time', () => {
    expect(exportHeaderLines(header)).toEqual([
      'scope: workspace',
      'graph_version: 7',
      'computed_at: 1000',
    ])
  })

  it('names the scope for a page and a cluster', () => {
    expect(exportHeaderLines({ ...header, scope: { kind: 'page', id: 'p1' } })[0]).toBe(
      'scope: page:p1',
    )
    expect(exportHeaderLines({ ...header, scope: { kind: 'cluster', id: 'c1' } })[0]).toBe(
      'scope: cluster:c1',
    )
  })

  it('says the numbers are scoped to readable pages', () => {
    expect(exportHeaderLines({ ...header, readableScoped: true })).toContain(
      'scope_note: readable pages only',
    )
  })

  it('carries the stale marker with its timestamp', () => {
    const lines = exportHeaderLines({ ...header, stale: true })
    expect(lines.some((line) => line.startsWith('stale: true'))).toBe(true)
    expect(lines[lines.length - 1]).toContain('1000')
  })

  it('never refreshes a stale result during an export', () => {
    expect(exportRefreshesStale()).toBe(false)
    expect(staleExportLine(1000)).toEqual({ key: 'export.stale', params: { computedAt: 1000 } })
  })
})

describe('csv escaping', () => {
  it('leaves a plain value alone', () => {
    expect(csvEscape('Alpha')).toBe('Alpha')
  })

  it('quotes a value with a comma, a quote or a newline', () => {
    expect(csvEscape('a,b')).toBe('"a,b"')
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""')
    expect(csvEscape('line\nbreak')).toBe('"line\nbreak"')
  })

  it('escapes a title a spreadsheet would read as a formula', () => {
    expect(escapeFormula('=SUM(A1)')).toBe("'=SUM(A1)")
    expect(csvEscape('+1')).toBe("'+1")
    expect(csvEscape('-danger')).toBe("'-danger")
    expect(csvEscape('@ref')).toBe("'@ref")
    expect(csvEscape('safe')).toBe('safe')
  })

  it('keeps Arabic text as it is', () => {
    expect(csvEscape('مقدمة')).toBe('مقدمة')
  })

  it('writes header lines as comment rows and then the table', () => {
    const doc = csvDocument(['scope: workspace'], ['page', 'links'], [['Alpha', '3']])
    expect(doc.split('\n')).toEqual(['# scope: workspace', 'page,links', 'Alpha,3'])
  })
})

describe('path and cluster rows', () => {
  it('lists path steps in order with their link types', () => {
    expect(
      pathExportRows([
        { title: 'Alpha', linkType: 'prerequisite' },
        { title: 'Beta', linkType: 'prerequisite' },
      ]),
    ).toEqual([
      ['1', 'Alpha', 'prerequisite'],
      ['2', 'Beta', 'prerequisite'],
    ])
  })

  it('lists each cluster with its pages and label', () => {
    expect(
      clusterExportRows([
        { label: 'Biology', pages: ['Cells', 'Genes'] },
        { label: 'Math', pages: ['Sets'] },
      ]),
    ).toEqual([
      ['Biology', 'Cells'],
      ['Biology', 'Genes'],
      ['Math', 'Sets'],
    ])
  })
})

describe('markdown report', () => {
  const report = markdownReport({
    title: 'Graph insights',
    header: ['scope: workspace', 'graph_version: 7'],
    sections: [
      { heading: 'Bridges', columns: ['page', 'links'], rows: [[pageLink('Alpha'), '12']] },
    ],
  })

  it('has a header block and one table per section', () => {
    expect(report).toContain('# Graph insights')
    expect(report).toContain('- scope: workspace')
    expect(report).toContain('## Bridges')
    expect(report).toContain('| page | links |')
  })

  it('links every page it names', () => {
    expect(report).toContain('[[Alpha]]')
    expect(pageLink('Beta')).toBe('[[Beta]]')
  })

  it('escapes a pipe inside a cell', () => {
    const withPipe = markdownReport({
      title: 'T',
      header: [],
      sections: [{ heading: 'S', columns: ['a'], rows: [['x|y']] }],
    })
    expect(withPipe).toContain('x\\|y')
  })
})

describe('large exports', () => {
  it('asks for confirmation over five thousand rows with the count', () => {
    expect(planExport({ rows: EXPORT_CONFIRM_ROWS + 1, format: 'csv' })).toEqual({
      needsConfirm: true,
      count: EXPORT_CONFIRM_ROWS + 1,
      key: 'export.confirm-large',
      params: { count: EXPORT_CONFIRM_ROWS + 1 },
    })
  })

  it('exports a small file without asking', () => {
    expect(planExport({ rows: 10, format: 'csv' })).toEqual({ needsConfirm: false, count: 10 })
  })

  it('refuses a folder the viewer cannot write to before starting', () => {
    expect(planExport({ rows: 10, format: 'markdown', folderAccess: false })).toEqual({
      refused: 'folder-access',
      key: 'export.folder-denied',
    })
  })

  it('leaves no partial file when cancelled', () => {
    expect(exportCancelled()).toEqual({ key: 'export.cancelled', partialFile: false })
  })

  it('shows the reason and keeps no file when it fails', () => {
    expect(exportFailed('disk full')).toEqual({
      key: 'export.failed',
      params: { reason: 'disk full' },
      fileKept: false,
    })
  })
})

describe('readable scope', () => {
  it('drops rows for pages the viewer cannot read', () => {
    const rows = [
      { pageId: 'p1', title: 'Alpha' },
      { pageId: 'secret', title: 'Hidden' },
    ]
    expect(filterReadableRows(rows, (pageId) => pageId !== 'secret')).toEqual([
      { pageId: 'p1', title: 'Alpha' },
    ])
  })
})
