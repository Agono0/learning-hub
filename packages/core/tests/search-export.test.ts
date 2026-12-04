import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import {
  MAX_SEARCH_EXPORT_ROWS,
  exportSearchResults,
  type SearchExportRow,
} from '../src/search/export'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); these cases assert the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

const en = createTranslator('en')
const ar = createTranslator('ar')

function row(over: Partial<SearchExportRow> = {}): SearchExportRow {
  return {
    title: 'Fractions',
    author: 'Mona',
    date: '2026-02-03',
    snippet: 'a half is one of two equal parts',
    actionable: true,
    ...over,
  }
}

const base = {
  query: 'fractions',
  filters: ['kind:card'],
  rows: [row(), row({ title: 'Decimals' })],
  t: en.t,
}

describe('search result export (COL-432)', () => {
  it('exports the set it is given and nothing else (rule 1)', () => {
    const out = exportSearchResults({ ...base, format: 'json' })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const parsed = JSON.parse(out.body) as { rows: unknown[] }
    expect(parsed.rows).toHaveLength(2)
    expect(out.rowCount).toBe(2)
    expect(parsed.rows).toHaveLength(out.rowCount)
  })

  it('writes four fields per row and no body text (rule 2)', () => {
    const out = exportSearchResults({ ...base, format: 'json' })
    if (!out.ok) throw new Error('expected a file')
    const parsed = JSON.parse(out.body) as { rows: Record<string, unknown>[] }
    for (const written of parsed.rows) {
      expect(Object.keys(written).sort()).toEqual(['author', 'date', 'snippet', 'title'])
    }
  })

  it('leaves out rows the searcher cannot act on and counts them (rule 3)', () => {
    const out = exportSearchResults({
      ...base,
      format: 'markdown',
      rows: [row(), row({ title: 'Hidden', actionable: false }), row({ actionable: false })],
    })
    if (!out.ok) throw new Error('expected a file')
    expect(out.rowCount).toBe(1)
    expect(out.leftOutCount).toBe(2)
    expect(out.body).toContain('2 more rows are not in this file')
    expect(out.body).not.toContain('Hidden')
  })

  it('names the query and the filters in the header (rule 4)', () => {
    const out = exportSearchResults({ ...base, format: 'markdown' })
    if (!out.ok) throw new Error('expected a file')
    expect(out.body).toContain('Query: fractions')
    expect(out.body).toContain('Filters: kind:card')
    expect(out.body).toContain('Rows: 2')
  })

  it('says so when there are no filters instead of an empty line', () => {
    const out = exportSearchResults({ ...base, format: 'html', filters: [] })
    if (!out.ok) throw new Error('expected a file')
    expect(out.body).toContain('Filters: none')
    // Never an empty filters line: "Filters: " with nothing after it.
    expect(out.body).not.toContain('Filters: </li>')
  })

  it('refuses a set over the cap with the count and the cap (rule 5)', () => {
    const rows = Array.from({ length: MAX_SEARCH_EXPORT_ROWS + 1 }, () => row())
    const out = exportSearchResults({ ...base, format: 'markdown', rows })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('too-many')
    expect(out).toMatchObject({ rowCount: MAX_SEARCH_EXPORT_ROWS + 1, cap: MAX_SEARCH_EXPORT_ROWS })
    expect(out.messageKey).toBe('collab.search.export.too-many')
  })

  it('accepts exactly the cap', () => {
    const rows = Array.from({ length: MAX_SEARCH_EXPORT_ROWS }, () => row())
    const out = exportSearchResults({ ...base, format: 'json', rows })
    expect(out.ok).toBe(true)
  })

  it('refuses a set where every row was left out, and says how many (rule 6)', () => {
    const out = exportSearchResults({
      ...base,
      format: 'markdown',
      rows: [row({ actionable: false }), row({ actionable: false })],
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('empty')
    if (out.reason !== 'empty') return
    expect(out.leftOutCount).toBe(2)
  })

  it('refuses an unknown format', () => {
    const out = exportSearchResults({
      ...base,
      format: 'xlsx' as unknown as 'json',
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('bad-format')
  })

  it('escapes text and keeps direction in html, with no script and no remote resource', () => {
    const out = exportSearchResults({
      ...base,
      format: 'html',
      rows: [row({ title: '<script>alert(1)</script>', snippet: 'a & b' })],
    })
    if (!out.ok) throw new Error('expected a file')
    expect(out.body).not.toContain('<script>')
    expect(out.body).toContain('&lt;script&gt;')
    expect(out.body).toContain('a &amp; b')
    expect(out.body).toContain('dir="auto"')
    expect(out.body).not.toMatch(/src="http/)
  })

  it('gives pdf the print stylesheet and the pdf marker, and html neither', () => {
    const pdf = exportSearchResults({ ...base, format: 'pdf' })
    const html = exportSearchResults({ ...base, format: 'html' })
    if (!pdf.ok || !html.ok) throw new Error('expected files')
    expect(pdf.body).toContain('page-break-after')
    expect(pdf.body).toContain('data-export="pdf"')
    expect(html.body).not.toContain('page-break-after')
    expect(pdf.fileName.endsWith('.pdf')).toBe(true)
  })

  it('names the file from the query in the caller’s script', () => {
    const out = exportSearchResults({ ...base, format: 'markdown', query: 'كسور' })
    if (!out.ok) throw new Error('expected a file')
    expect(out.fileName.endsWith('.md')).toBe(true)
    expect(out.fileName).toContain('كسور')
    expect(out.mimeType).toContain('text/markdown')
  })

  it('is deterministic: the same input produces the same bytes', () => {
    const first = exportSearchResults({ ...base, format: 'html' })
    const second = exportSearchResults({ ...base, format: 'html' })
    if (!first.ok || !second.ok) throw new Error('expected files')
    expect(first.body).toBe(second.body)
  })

  it('writes the header in Arabic when the translator is Arabic', () => {
    const out = exportSearchResults({ ...base, format: 'markdown', t: ar.t })
    if (!out.ok) throw new Error('expected a file')
    expect(out.body).toContain(`الاستعلام: ${iso('fractions')}`)
    expect(out.body).not.toContain('Query:')
  })
})
