/** Exporting a document with its annotations (spec 18/07 RAX-007). */
import { describe, expect, it } from 'vitest'
import {
  EXPORT_LABELS_AR,
  citationLine,
  exportDocumentMarkdown,
  exportFileName,
} from '../src/reading/export'

const base = {
  title: 'The Reading Mind',
  author: 'Daniel Willingham',
  url: 'https://example.org/reading-mind',
  exportDate: '2026-12-01',
}

describe('document export', () => {
  it('carries the title, the citation and the export date', () => {
    const md = exportDocumentMarkdown({
      ...base,
      annotations: [{ quote: 'Reading is thinking', page: 12 }],
    })
    expect(md.startsWith('# The Reading Mind')).toBe(true)
    expect(md).toContain('Daniel Willingham')
    expect(md).toContain('https://example.org/reading-mind')
    expect(md).toContain('Exported 2026-12-01')
    expect(md).toContain('“Reading is thinking” — page 12')
  })

  it('puts a note under its quote', () => {
    const md = exportDocumentMarkdown({
      ...base,
      annotations: [{ quote: 'A quote', note: 'Why it matters', page: 3 }],
    })
    expect(md).toContain('  - Note: Why it matters')
  })

  it('exports a source with no annotations as a complete record', () => {
    const md = exportDocumentMarkdown({ ...base, annotations: [] })
    expect(md).toContain('## Annotations')
    expect(md).toContain('No annotations.')
    expect(md).toContain('Exported 2026-12-01')
  })

  it('uses the document language labels', () => {
    const md = exportDocumentMarkdown({
      ...base,
      annotations: [{ quote: 'اقتباس', page: 2 }],
      labels: EXPORT_LABELS_AR,
    })
    expect(md).toContain('## التعليقات')
    expect(md).toContain('صفحة 2')
  })

  it('names the file after the title, in any script', () => {
    expect(exportFileName('The Reading Mind')).toBe('the-reading-mind.md')
    expect(exportFileName('  ')).toBe('reading.md')
    expect(exportFileName('مقدمة في القراءة')).toBe('مقدمة-في-القراءة.md')
  })

  it('builds the citation line without empty parts', () => {
    const line = citationLine(
      { ...base, author: null, url: null, annotations: [] },
      {
        annotations: '',
        noAnnotations: '',
        detached: 'Detached',
        exportedOn: 'Exported',
        source: '',
        page: '',
        note: '',
      },
    )
    expect(line).toBe('Exported 2026-12-01')
  })
})
